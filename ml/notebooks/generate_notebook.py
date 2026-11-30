import json
import os

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
nb_dir = os.path.join(PROJECT_ROOT, "ml", "notebooks")
os.makedirs(nb_dir, exist_ok=True)
nb_path = os.path.join(nb_dir, "Rainfall_Prediction_Model.ipynb")

cells = [
    {
        "cell_type": "markdown",
        "metadata": {},
        "source": [
            "# Predictive Modeling of Next-Day Rainfall for Kolkata Using Machine Learning\n",
            "**Environmental Studies (EVS) — Topic 1: Climate Change & Weather Prediction**  \n",
            "**Institution:** Techno India University, West Bengal  \n",
            "**Data Source:** Copernicus Climate Change Service (ECMWF ERA5 Reanalysis) & IMD Standards  \n",
            "**Target Location:** Kolkata ($22.57^\\circ\\text{N}, 88.36^\\circ\\text{E}$)  \n",
            "**Algorithm:** Two-Stage Compound XGBoost (Classifier + Regressor)"
        ]
    },
    {
        "cell_type": "markdown",
        "metadata": {},
        "source": [
            "## 1. Project Background & Environmental Significance\n",
            "Kolkata experiences high vulnerability to sudden extreme downpours, especially during the Southwest Monsoon (June–September) and pre-monsoon convective thunderstorms (*Kalbaishakhi*). Unexpected downpours overwhelm municipal drainage sluices and cause debilitating urban waterlogging.\n",
            "\n",
            "In this study, we build a **Two-Stage Machine Learning Pipeline**:\n",
            "1. **Stage 1 (Classification):** Extreme Gradient Boosted Classifier predicting **Rain vs. No-Rain** for tomorrow ($t+1$).\n",
            "2. **Stage 2 (Regression):** Extreme Gradient Boosted Regressor predicting the **precipitation intensity ($mm$)** on predicted rain days."
        ]
    },
    {
        "cell_type": "code",
        "execution_count": None,
        "metadata": {},
        "outputs": [],
        "source": [
            "# Step 1: Import Core Scientific & Machine Learning Libraries\n",
            "import os\n",
            "import csv\n",
            "import math\n",
            "import numpy as np\n",
            "from datetime import datetime\n",
            "\n",
            "from sklearn.metrics import (\n",
            "    accuracy_score, precision_score, recall_score, f1_score,\n",
            "    roc_auc_score, roc_curve, confusion_matrix,\n",
            "    mean_absolute_error, mean_squared_error, r2_score\n",
            ")\n",
            "from xgboost import XGBClassifier, XGBRegressor\n",
            "print('Environment initialized successfully!')"
        ]
    },
    {
        "cell_type": "markdown",
        "metadata": {},
        "source": [
            "## 2. Load Processed Atmospheric Feature Dataset\n",
            "The dataset contains 6,145 continuous daily records for Kolkata (2010–2026) with 34 engineered atmospheric physics features:\n",
            "- **Thermodynamics:** Dew point depression, vapor pressure deficit, relative humidity, diurnal temperature range.\n",
            "- **Barometric Pressure:** Surface pressure, 24h & 48h pressure tendencies (trough drops).\n",
            "- **Kinematics:** $u$ and $v$ wind vectors (Bay of Bengal maritime moisture advection).\n",
            "- **Autoregressive Memory:** Rain at $t, t-1, t-2, t-3, t-7$, cumulative 3-day & 7-day sums, rain streak counter."
        ]
    },
    {
        "cell_type": "code",
        "execution_count": None,
        "metadata": {},
        "outputs": [],
        "source": [
            "# Step 2: Load the Feature Matrix\n",
            "candidates = [\n",
            "    os.path.join('..', '..', 'dataset', 'processed', 'rainfall_engineered_features.csv'),\n",
            "    os.path.join('dataset', 'processed', 'rainfall_engineered_features.csv'),\n",
            "    os.path.join('..', 'data', 'processed', 'rainfall_engineered_features.csv'),\n",
            "    os.path.join('data', 'processed', 'rainfall_engineered_features.csv'),\n",
            "]\n",
            "csv_path = next((p for p in candidates if os.path.exists(p)), candidates[0])\n",
            "\n",
            "with open(csv_path, 'r', encoding='utf-8') as f:\n",
            "    reader = csv.DictReader(f)\n",
            "    rows = list(reader)\n",
            "\n",
            "print(f'Total Daily Observations Loaded: {len(rows)}')\n",
            "ignore = {'date', 'tomorrow_date', 'target_rain_tomorrow_binary', 'target_rain_tomorrow_amount'}\n",
            "feature_cols = [c for c in reader.fieldnames if c not in ignore]\n",
            "print(f'Number of Atmospheric Predictors: {len(feature_cols)}')\n",
            "\n",
            "# Construct NumPy feature matrices\n",
            "dates = np.array([r['date'] for r in rows])\n",
            "X = np.array([[float(r[c]) for c in feature_cols] for r in rows], dtype=np.float32)\n",
            "y_bin = np.array([int(r['target_rain_tomorrow_binary']) for r in rows], dtype=np.int32)\n",
            "y_amt = np.array([float(r['target_rain_tomorrow_amount']) for r in rows], dtype=np.float32)\n",
            "precip_today = np.array([float(r['precip_today']) for r in rows], dtype=np.float32)\n",
            "print('Feature matrix shape:', X.shape)"
        ]
    },
    {
        "cell_type": "markdown",
        "metadata": {},
        "source": [
            "## 3. Chronological Train-Test Split (Zero Data Leakage)\n",
            "We strictly partition the timeline chronologically to prevent lookahead bias:\n",
            "- **Training Window:** 2010 to 2023 (~5,106 days)\n",
            "- **Holdout Test Window:** 2024 to November 2026 (~1,039 days of forward unseen reality)"
        ]
    },
    {
        "cell_type": "code",
        "execution_count": None,
        "metadata": {},
        "outputs": [],
        "source": [
            "split_date = '2024-01-01'\n",
            "train_mask = dates < split_date\n",
            "test_mask = dates >= split_date\n",
            "\n",
            "X_train, y_bin_train, y_amt_train = X[train_mask], y_bin[train_mask], y_amt[train_mask]\n",
            "X_test, y_bin_test, y_amt_test = X[test_mask], y_bin[test_mask], y_amt[test_mask]\n",
            "\n",
            "print(f'Training Samples: {len(X_train)} days')\n",
            "print(f'Holdout Test Samples: {len(X_test)} days')"
        ]
    },
    {
        "cell_type": "markdown",
        "metadata": {},
        "source": [
            "## 4. Benchmark Baseline Models\n",
            "To prove the machine learning model is providing real scientific value, it must decisively beat the **Persistence Baseline** (*'Tomorrow will rain if it rained today'*)."
        ]
    },
    {
        "cell_type": "code",
        "execution_count": None,
        "metadata": {},
        "outputs": [],
        "source": [
            "precip_today_test = precip_today[test_mask]\n",
            "persist_preds = np.where(precip_today_test >= 2.5, 1, 0)\n",
            "\n",
            "persist_acc = accuracy_score(y_bin_test, persist_preds)\n",
            "persist_f1 = f1_score(y_bin_test, persist_preds, zero_division=0)\n",
            "persist_mae = mean_absolute_error(y_amt_test, precip_today_test)\n",
            "\n",
            "print(f'Persistence Baseline Accuracy: {persist_acc*100:.2f}%')\n",
            "print(f'Persistence Baseline F1-Score: {persist_f1:.4f}')\n",
            "print(f'Persistence Baseline MAE:      {persist_mae:.2f} mm')"
        ]
    },
    {
        "cell_type": "markdown",
        "metadata": {},
        "source": [
            "## 5. Train Stage 1: XGBoost Rain Occurrence Classifier\n",
            "We train an `XGBClassifier` using gradient-boosted decision trees with L1/L2 regularization and class-balance adjustment (`scale_pos_weight`)."
        ]
    },
    {
        "cell_type": "code",
        "execution_count": None,
        "metadata": {},
        "outputs": [],
        "source": [
            "neg_count = np.sum(y_bin_train == 0)\n",
            "pos_count = np.sum(y_bin_train == 1)\n",
            "scale_pos_weight = neg_count / pos_count\n",
            "\n",
            "clf = XGBClassifier(\n",
            "    n_estimators=350,\n",
            "    max_depth=5,\n",
            "    learning_rate=0.03,\n",
            "    subsample=0.85,\n",
            "    colsample_bytree=0.85,\n",
            "    scale_pos_weight=scale_pos_weight,\n",
            "    reg_alpha=0.5,\n",
            "    reg_lambda=1.5,\n",
            "    random_state=42,\n",
            "    eval_metric='logloss',\n",
            "    n_jobs=-1\n",
            ")\n",
            "clf.fit(X_train, y_bin_train)\n",
            "\n",
            "y_pred_proba = clf.predict_proba(X_test)[:, 1]\n",
            "y_pred_bin = (y_pred_proba >= 0.5).astype(int)\n",
            "\n",
            "clf_acc = accuracy_score(y_bin_test, y_pred_bin)\n",
            "clf_auc = roc_auc_score(y_bin_test, y_pred_proba)\n",
            "clf_f1 = f1_score(y_bin_test, y_pred_bin)\n",
            "\n",
            "print('=' * 50)\n",
            "print(f'XGBoost Classifier Accuracy: {clf_acc*100:.2f}% (vs Baseline: {persist_acc*100:.2f}%)')\n",
            "print(f'XGBoost Classifier ROC-AUC:  {clf_auc:.4f}')\n",
            "print(f'XGBoost Classifier F1-Score: {clf_f1:.4f}')\n",
            "print('=' * 50)"
        ]
    },
    {
        "cell_type": "markdown",
        "metadata": {},
        "source": [
            "## 6. Train Stage 2: XGBoost Precipitation Amount Regressor\n",
            "On predicted rain days, we estimate the precipitation volume ($mm$) to identify potential urban waterlogging hazards ($>64.5\\text{ mm}$ heavy rain threshold)."
        ]
    },
    {
        "cell_type": "code",
        "execution_count": None,
        "metadata": {},
        "outputs": [],
        "source": [
            "rain_days_train = y_amt_train >= 0.1\n",
            "reg = XGBRegressor(\n",
            "    n_estimators=300,\n",
            "    max_depth=4,\n",
            "    learning_rate=0.03,\n",
            "    subsample=0.85,\n",
            "    colsample_bytree=0.85,\n",
            "    reg_alpha=1.0,\n",
            "    reg_lambda=2.0,\n",
            "    random_state=42,\n",
            "    n_jobs=-1\n",
            ")\n",
            "reg.fit(X_train[rain_days_train], y_amt_train[rain_days_train])\n",
            "\n",
            "# End-to-end compound inference\n",
            "raw_reg_preds = reg.predict(X_test)\n",
            "combined_amounts = np.where(y_pred_bin == 1, np.maximum(0.0, raw_reg_preds), 0.0)\n",
            "\n",
            "compound_mae = mean_absolute_error(y_amt_test, combined_amounts)\n",
            "error_reduction = ((persist_mae - compound_mae) / persist_mae) * 100\n",
            "\n",
            "print('=' * 50)\n",
            "print(f'Compound Model MAE:        {compound_mae:.2f} mm (vs Persistence: {persist_mae:.2f} mm)')\n",
            "print(f'Error Reduction:           {error_reduction:.1f}% reduction in forecasting error')\n",
            "print('=' * 50)"
        ]
    },
    {
        "cell_type": "markdown",
        "metadata": {},
        "source": [
            "## 7. Atmospheric Feature Importance Analysis\n",
            "We inspect the top physical drivers that influenced the tree splits to ensure scientific validity."
        ]
    },
    {
        "cell_type": "code",
        "execution_count": None,
        "metadata": {},
        "outputs": [],
        "source": [
            "importances = clf.feature_importances_\n",
            "top_idx = np.argsort(importances)[::-1]\n",
            "\n",
            "print('Top 10 Atmospheric Drivers in Decision Trees:')\n",
            "for rank, idx in enumerate(top_idx[:10], start=1):\n",
            "    print(f'{rank:2d}. {feature_cols[idx]:<25}: {importances[idx]*100:.2f}%')"
        ]
    }
]

nb_json = {
    "cells": cells,
    "metadata": {
        "language_info": {"name": "python", "version": "3.14"},
        "kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"}
    },
    "nbformat": 4,
    "nbformat_minor": 4
}

with open(nb_path, 'w', encoding='utf-8') as f:
    json.dump(nb_json, f, indent=2)

print(f"Jupyter Notebook successfully created at: {nb_path}")

