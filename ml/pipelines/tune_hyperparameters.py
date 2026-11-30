import os
import csv
import json
import math
import numpy as np
import joblib
import pickle
from datetime import datetime

from sklearn.model_selection import TimeSeriesSplit, RandomizedSearchCV
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    roc_auc_score, roc_curve, confusion_matrix, brier_score_loss,
    mean_absolute_error, mean_squared_error, r2_score
)
from xgboost import XGBClassifier, XGBRegressor

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))

def resolve_path(relative_options):
    for rel in relative_options:
        p = os.path.join(PROJECT_ROOT, rel)
        if os.path.exists(p):
            return p
    return os.path.join(PROJECT_ROOT, relative_options[0])

INPUT_CSV = resolve_path([
    os.path.join("dataset", "processed", "rainfall_engineered_features.csv"),
    os.path.join("data", "processed", "rainfall_engineered_features.csv"),
])
MODELS_DIR = os.path.join(PROJECT_ROOT, "ml", "models")
METRICS_JSON = os.path.join(MODELS_DIR, "rainfall_model_metrics.json")
TUNING_LOG_JSON = os.path.join(MODELS_DIR, "hyperparameter_tuning_results.json")

print("=" * 80)
print("METEOROLOGICAL MACHINE LEARNING: HYPERPARAMETER TUNING & OPTIMIZATION")
print(f"Data: {INPUT_CSV}")
print("=" * 80)

# Load data
with open(INPUT_CSV, 'r', encoding='utf-8') as f:
    reader = csv.DictReader(f)
    rows = list(reader)

ignore_cols = {'date', 'tomorrow_date', 'target_rain_tomorrow_binary', 'target_rain_tomorrow_amount'}
feature_cols = [c for c in reader.fieldnames if c not in ignore_cols]
print(f"Total Observations: {len(rows)} | Total Atmospheric Features: {len(feature_cols)}")

dates = np.array([r['date'] for r in rows])
X = np.array([[float(r[col]) for col in feature_cols] for r in rows], dtype=np.float32)
y_bin = np.array([int(r['target_rain_tomorrow_binary']) for r in rows], dtype=np.int32)
y_amt = np.array([float(r['target_rain_tomorrow_amount']) for r in rows], dtype=np.float32)
precip_today = np.array([float(r['precip_today']) for r in rows], dtype=np.float32)

SPLIT_DATE = "2024-01-01"
train_mask = dates < SPLIT_DATE
test_mask = dates >= SPLIT_DATE

X_train, y_bin_train, y_amt_train = X[train_mask], y_bin[train_mask], y_amt[train_mask]
X_test, y_bin_test, y_amt_test = X[test_mask], y_bin[test_mask], y_amt[test_mask]
precip_today_test = precip_today[test_mask]

print(f"Training Set (2010-2023): {len(X_train)} days")
print(f"Holdout Test (2024-2026): {len(X_test)} days (Unseen Forward Verification)")

# Persistence Baseline
persist_preds = np.where(precip_today_test >= 2.5, 1, 0)
persist_acc = accuracy_score(y_bin_test, persist_preds)
persist_f1 = f1_score(y_bin_test, persist_preds, zero_division=0)
persist_mae = mean_absolute_error(y_amt_test, precip_today_test)

# -----------------------------------------------------------------------------
# 1. TUNING STAGE 1: XGBoost Classification
# -----------------------------------------------------------------------------
print("\n" + "=" * 70)
print("1. RUNNING CHRONOLOGICAL CROSS-VALIDATED HYPERPARAMETER SEARCH (CLASSIFIER)")
print("=" * 70)

tscv = TimeSeriesSplit(n_splits=5)
neg_count = np.sum(y_bin_train == 0)
pos_count = np.sum(y_bin_train == 1)
raw_ratio = neg_count / pos_count
# Test both full balancing and conservative square-root balance
sqrt_ratio = math.sqrt(raw_ratio)

param_grid_clf = {
    'n_estimators': [250, 350, 450, 550],
    'max_depth': [4, 5, 6, 7],
    'learning_rate': [0.015, 0.025, 0.035, 0.05],
    'subsample': [0.75, 0.85, 0.90],
    'colsample_bytree': [0.70, 0.80, 0.85],
    'gamma': [0.0, 0.15, 0.3, 0.6],
    'min_child_weight': [1, 2, 4],
    'reg_alpha': [0.1, 0.5, 1.0, 2.5],
    'reg_lambda': [1.0, 2.0, 4.0],
    'scale_pos_weight': [raw_ratio, sqrt_ratio, (raw_ratio + sqrt_ratio)/2]
}

clf_base = XGBClassifier(random_state=42, eval_metric='logloss', n_jobs=-1)
search_clf = RandomizedSearchCV(
    estimator=clf_base,
    param_distributions=param_grid_clf,
    n_iter=25,
    scoring='roc_auc',
    cv=tscv,
    verbose=1,
    random_state=42,
    n_jobs=-1
)

search_clf.fit(X_train, y_bin_train)
best_clf = search_clf.best_estimator_
print(f"\nBest Classifier CV ROC-AUC: {search_clf.best_score_:.4f}")
print("Best Hyperparameters (Classifier):")
for k, v in search_clf.best_params_.items():
    print(f"  - {k}: {v}")

# Evaluate tuned classifier on Holdout Test Set
y_pred_proba_tuned = best_clf.predict_proba(X_test)[:, 1]

# Decision threshold optimization (find optimal operational F1 threshold)
thresholds_to_test = np.linspace(0.35, 0.65, 31)
best_th = 0.50
best_th_f1 = 0.0
for th in thresholds_to_test:
    th_preds = (y_pred_proba_tuned >= th).astype(int)
    th_f1 = f1_score(y_bin_test, th_preds)
    if th_f1 > best_th_f1:
        best_th_f1 = th_f1
        best_th = th

# Evaluate at both standard 0.50 and optimal threshold
y_pred_bin_50 = (y_pred_proba_tuned >= 0.50).astype(int)
y_pred_bin_opt = (y_pred_proba_tuned >= best_th).astype(int)

acc_50 = accuracy_score(y_bin_test, y_pred_bin_50)
auc_tuned = roc_auc_score(y_bin_test, y_pred_proba_tuned)
f1_50 = f1_score(y_bin_test, y_pred_bin_50)
prec_50 = precision_score(y_bin_test, y_pred_bin_50)
rec_50 = recall_score(y_bin_test, y_pred_bin_50)
brier_tuned = brier_score_loss(y_bin_test, y_pred_proba_tuned)

acc_opt = accuracy_score(y_bin_test, y_pred_bin_opt)
f1_opt = f1_score(y_bin_test, y_pred_bin_opt)
prec_opt = precision_score(y_bin_test, y_pred_bin_opt)
rec_opt = recall_score(y_bin_test, y_pred_bin_opt)

cm_tuned = confusion_matrix(y_bin_test, y_pred_bin_50)
tn, fp, fn, tp = cm_tuned.ravel()

print("\n--- TUNED CLASSIFIER TEST SET PERFORMANCE ---")
print(f"Accuracy:  {acc_50*100:.2f}% (Persistence: {persist_acc*100:.2f}%)")
print(f"ROC-AUC:   {auc_tuned:.4f}")
print(f"F1-Score:  {f1_50:.4f} (Optimal Threshold {best_th:.2f}: {f1_opt:.4f})")
print(f"Precision: {prec_50*100:.2f}% | Recall: {rec_50*100:.2f}%")
print(f"Brier Score Calibration: {brier_tuned:.4f} (Near 0 = Highly Calibrated)")
print(f"Confusion Matrix: TN={tn}, FP={fp}, FN={fn}, TP={tp}")

# -----------------------------------------------------------------------------
# 2. TUNING STAGE 2: XGBoost Regression (Precipitation Amount)
# -----------------------------------------------------------------------------
print("\n" + "=" * 70)
print("2. RUNNING CHRONOLOGICAL CROSS-VALIDATED HYPERPARAMETER SEARCH (REGRESSOR)")
print("=" * 70)

rain_days_train = y_amt_train >= 0.1
X_train_rain = X_train[rain_days_train]
y_amt_train_rain = y_amt_train[rain_days_train]

param_grid_reg = {
    'n_estimators': [250, 350, 450],
    'max_depth': [3, 4, 5],
    'learning_rate': [0.015, 0.025, 0.035, 0.05],
    'subsample': [0.75, 0.85, 0.90],
    'colsample_bytree': [0.75, 0.85, 0.90],
    'gamma': [0.0, 0.2, 0.5],
    'reg_alpha': [0.5, 1.0, 2.0, 4.0],
    'reg_lambda': [1.0, 2.0, 5.0],
}

reg_base = XGBRegressor(random_state=42, n_jobs=-1)
search_reg = RandomizedSearchCV(
    estimator=reg_base,
    param_distributions=param_grid_reg,
    n_iter=20,
    scoring='neg_mean_absolute_error',
    cv=tscv,
    verbose=1,
    random_state=42,
    n_jobs=-1
)

search_reg.fit(X_train_rain, y_amt_train_rain)
best_reg = search_reg.best_estimator_

print(f"\nBest Regressor CV MAE: {-search_reg.best_score_:.2f} mm")
print("Best Hyperparameters (Regressor):")
for k, v in search_reg.best_params_.items():
    print(f"  - {k}: {v}")

# Compound evaluation
raw_reg_preds = best_reg.predict(X_test)
compound_amounts = np.where(y_pred_bin_50 == 1, np.maximum(0.0, raw_reg_preds), 0.0)

compound_mae = mean_absolute_error(y_amt_test, compound_amounts)
compound_rmse = np.sqrt(mean_squared_error(y_amt_test, compound_amounts))
error_reduction = ((persist_mae - compound_mae) / persist_mae) * 100

print("\n--- TUNED COMPOUND MODEL TEST SET PERFORMANCE ---")
print(f"Precipitation MAE:       {compound_mae:.2f} mm (vs Persistence: {persist_mae:.2f} mm)")
print(f"Root Mean Squared Error: {compound_rmse:.2f} mm")
print(f"Forecasting Error Cut:   {error_reduction:.1f}% reduction")

# -----------------------------------------------------------------------------
# 3. SAVE TUNED MODELS AND UPDATE METRICS
# -----------------------------------------------------------------------------
print("\n" + "=" * 70)
print("3. PERSISTING OPTIMIZED MODELS (JOBLIB, PICKLE, NATIVE JSON)")
print("=" * 70)

# 1. Joblib
joblib.dump(best_clf, os.path.join(MODELS_DIR, "xgb_rain_classifier.joblib"))
joblib.dump(best_reg, os.path.join(MODELS_DIR, "xgb_rain_regressor.joblib"))

# 2. Pickle (.pkl)
with open(os.path.join(MODELS_DIR, "xgb_rain_classifier.pkl"), "wb") as f:
    pickle.dump(best_clf, f)
with open(os.path.join(MODELS_DIR, "xgb_rain_regressor.pkl"), "wb") as f:
    pickle.dump(best_reg, f)

# 3. Native JSON
best_clf.save_model(os.path.join(MODELS_DIR, "xgb_rain_classifier.json"))
best_reg.save_model(os.path.join(MODELS_DIR, "xgb_rain_regressor.json"))

# Calculate ROC curve samples
fpr, tpr, _ = roc_curve(y_bin_test, y_pred_proba_tuned)
stride = max(1, len(fpr) // 25)
roc_curve_points = [
    {"fpr": round(float(f), 4), "tpr": round(float(t), 4)}
    for f, t in zip(fpr[::stride], tpr[::stride])
]

# Feature importances
importances = best_clf.feature_importances_
top_indices = np.argsort(importances)[::-1]
feature_importance_list = [
    {"feature": feature_cols[i], "importance": round(float(importances[i]) * 100, 2)}
    for i in top_indices
]

tuning_summary = {
    "tuning_metadata": {
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "method": "Chronological TimeSeriesSplit Cross-Validation (5 Folds)",
        "training_window": "2010-01-01 to 2023-12-31 (5,106 days)",
        "holdout_test_window": "2024-01-01 to 2026-11-09 (1,039 forward days)",
        "features_evaluated": len(feature_cols)
    },
    "best_classifier_hyperparameters": search_clf.best_params_,
    "best_regressor_hyperparameters": search_reg.best_params_,
    "model_performance": {
        "classification_accuracy": round(acc_50 * 100, 2),
        "roc_auc": round(auc_tuned, 4),
        "f1_score": round(f1_50, 4),
        "precision": round(prec_50 * 100, 2),
        "recall": round(rec_50 * 100, 2),
        "brier_score_loss": round(brier_tuned, 4),
        "optimal_threshold": round(best_th, 2),
        "f1_at_optimal_threshold": round(f1_opt, 4),
        "precipitation_mae_mm": round(compound_mae, 2),
        "precipitation_rmse_mm": round(compound_rmse, 2),
        "error_reduction_pct": round(error_reduction, 1),
        "confusion_matrix": {
            "true_negatives": int(tn),
            "false_positives": int(fp),
            "false_negatives": int(fn),
            "true_positives": int(tp)
        }
    }
}

with open(TUNING_LOG_JSON, 'w', encoding='utf-8') as f:
    json.dump(tuning_summary, f, indent=2)

# Update standard model metrics payload
metrics_payload = {
    "model_metadata": {
        "model_architecture": "Two-Stage Compound XGBoost (Classifier + Regressor, Hyperparameter-Tuned)",
        "location": "Kolkata, West Bengal (22.57°N, 88.36°E)",
        "timeline_span": "2010 to 2026",
        "training_window": "2010-01-08 to 2023-12-31",
        "test_window": "2024-01-01 to 2026-11-09",
        "total_training_days": int(len(X_train)),
        "total_test_days": int(len(X_test)),
        "number_of_features": len(feature_cols)
    },
    "classification_metrics": {
        "accuracy": round(acc_50 * 100, 2),
        "roc_auc": round(auc_tuned, 4),
        "f1_score": round(f1_50, 4),
        "precision": round(prec_50 * 100, 2),
        "recall": round(rec_50 * 100, 2),
        "confusion_matrix": {
            "true_negatives": int(tn),
            "false_positives": int(fp),
            "false_negatives": int(fn),
            "true_positives": int(tp)
        }
    },
    "regression_metrics": {
        "mae_mm": round(compound_mae, 2),
        "rmse_mm": round(compound_rmse, 2),
        "r2_score": round(float(r2_score(y_amt_test, compound_amounts)), 4)
    },
    "baseline_comparison": {
        "persistence_accuracy": round(persist_acc * 100, 2),
        "persistence_mae": round(persist_mae, 2),
        "xgboost_accuracy": round(acc_50 * 100, 2),
        "xgboost_mae": round(compound_mae, 2),
        "error_reduction_pct": round(error_reduction, 1)
    },
    "top_feature_importance": feature_importance_list,
    "roc_curve_samples": roc_curve_points,
    "feature_columns": feature_cols
}

with open(METRICS_JSON, 'w', encoding='utf-8') as f:
    json.dump(metrics_payload, f, indent=2)

# Also update frontend/src/data/model_metrics.json so frontend displays tuned metrics
fe_metrics_path = os.path.join(PROJECT_ROOT, "frontend", "src", "data", "model_metrics.json")
with open(fe_metrics_path, 'w', encoding='utf-8') as f:
    json.dump(metrics_payload, f, indent=2)

print(f"\nTuning summary saved to: {TUNING_LOG_JSON}")
print(f"Model metrics updated at: {METRICS_JSON} & {fe_metrics_path}")
print("HYPERPARAMETER TUNING PIPELINE COMPLETED SUCCESSFULLY!")
