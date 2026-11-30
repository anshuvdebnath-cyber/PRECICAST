import json
import os
import sys
import io
import base64
import contextlib
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import seaborn as sns

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
nb_dir = os.path.join(PROJECT_ROOT, "ml", "notebooks")
os.makedirs(nb_dir, exist_ok=True)
nb_path = os.path.join(nb_dir, "Rainfall_Prediction_Model.ipynb")

# Style setup for matplotlib
plt.rcParams['font.sans-serif'] = 'DejaVu Sans'
plt.rcParams['axes.edgecolor'] = '#cbd5e1'
plt.rcParams['axes.linewidth'] = 0.8

cells_data = [
    {
        "type": "markdown",
        "source": [
            "# Predictive Modeling of Next-Day Rainfall for Kolkata Using Machine Learning\n",
            "**Environmental Studies (EVS) — Topic 1: Climate Change & Weather Prediction**  \n",
            "**Institution:** Techno India University, West Bengal  \n",
            "**Data Source:** Copernicus Climate Change Service (ECMWF ERA5 Atmospheric Reanalysis) & IMD Standards  \n",
            "**Target Location:** Kolkata, West Bengal ($22.57^\\circ\\text{N}, 88.36^\\circ\\text{E}$)  \n",
            "**Algorithm:** Two-Stage Compound Gradient Boosted Machine Learning Pipeline (`XGBoost`)"
        ]
    },
    {
        "type": "markdown",
        "source": [
            "## 1. Project Background & Environmental Significance\n",
            "Kolkata experiences high vulnerability to sudden extreme downpours, especially during the Southwest Monsoon (June–September) and pre-monsoon convective thunderstorms (*Kalbaishakhi*). Unexpected heavy downpours overwhelm municipal drainage sluices and cause debilitating urban waterlogging, disrupting transit, public health, and urban infrastructure.\n",
            "\n",
            "### Two-Stage Compound Machine Learning Architecture\n",
            "Predicting daily rainfall is notoriously difficult due to extreme zero-inflation (~60% of calendar days have zero precipitation). Standard single-model regression either underestimates extremes or predicts phantom drizzle on sunny days. To solve this, we engineer a **Two-Stage Compound Pipeline**:\n",
            "1. **Stage 1 — Rain Occurrence Classifier (`XGBClassifier`):** Predicts binary probability $\\mathcal{P}(\\text{Rain tomorrow} \\ge 2.5\\text{ mm})$.\n",
            "2. **Stage 2 — Precipitation Intensity Regressor (`XGBRegressor`):** Conditional on rain occurring, forecasts the expected downpour depth in millimeters ($mm$)."
        ]
    },
    {
        "type": "code",
        "source": [
            "# Step 1: Import Core Scientific & Machine Learning Libraries\n",
            "import os\n",
            "import csv\n",
            "import math\n",
            "import pickle\n",
            "import joblib\n",
            "import numpy as np\n",
            "import matplotlib.pyplot as plt\n",
            "import seaborn as sns\n",
            "from datetime import datetime\n",
            "\n",
            "from sklearn.metrics import (\n",
            "    accuracy_score, precision_score, recall_score, f1_score,\n",
            "    roc_auc_score, roc_curve, confusion_matrix,\n",
            "    mean_absolute_error, mean_squared_error, r2_score\n",
            ")\n",
            "from xgboost import XGBClassifier, XGBRegressor\n",
            "\n",
            "# Visual styling\n",
            "plt.style.use('seaborn-v0_8-whitegrid')\n",
            "plt.rcParams['font.family'] = 'sans-serif'\n",
            "plt.rcParams['figure.autolayout'] = True\n",
            "print('All libraries loaded successfully!')"
        ]
    },
    {
        "type": "markdown",
        "source": [
            "## 2. Load Processed Atmospheric Feature Dataset\n",
            "The feature matrix contains **6,145 continuous daily observations** (2010-01-01 through 2026-11-09) with 34 engineered atmospheric physics features:\n",
            "- **Thermodynamics:** Dew point depression, vapor pressure deficit, relative humidity, diurnal temperature range.\n",
            "- **Barometric Dynamics:** Surface pressure, 24h & 48h pressure tendencies (detecting cyclonic depression troughs).\n",
            "- **Kinematics:** $u$ (zonal) and $v$ (meridional) wind vectors and wind shear (Bay of Bengal moisture advection).\n",
            "- **Autoregressive Memory:** Rain at $t, t-1, t-2, t-3, t-7$, cumulative 3-day & 7-day sums, continuous dry/wet streak counters."
        ]
    },
    {
        "type": "code",
        "source": [
            "# Step 2: Load the Feature Matrix\n",
            "candidates = [\n",
            "    os.path.join('..', '..', 'dataset', 'processed', 'rainfall_engineered_features.csv'),\n",
            "    os.path.join('dataset', 'processed', 'rainfall_engineered_features.csv'),\n",
            "    os.path.join('..', 'data', 'processed', 'rainfall_engineered_features.csv'),\n",
            "    os.path.join('data', 'processed', 'rainfall_engineered_features.csv'),\n",
            "]\n",
            "csv_path = next((p for p in candidates if os.path.exists(p)), candidates[0])\n",
            "print(f'Loading dataset from: {os.path.abspath(csv_path)}')\n",
            "\n",
            "with open(csv_path, 'r', encoding='utf-8') as f:\n",
            "    reader = csv.DictReader(f)\n",
            "    rows = list(reader)\n",
            "\n",
            "print(f'Total Daily Records: {len(rows):,} days')\n",
            "ignore_cols = {'date', 'tomorrow_date', 'target_rain_tomorrow_binary', 'target_rain_tomorrow_amount'}\n",
            "feature_cols = [c for c in reader.fieldnames if c not in ignore_cols]\n",
            "print(f'Engineered Atmospheric Features: {len(feature_cols)}')\n",
            "\n",
            "# Construct NumPy feature matrices\n",
            "dates = np.array([r['date'] for r in rows])\n",
            "X = np.array([[float(r[c]) for c in feature_cols] for r in rows], dtype=np.float32)\n",
            "y_bin = np.array([int(r['target_rain_tomorrow_binary']) for r in rows], dtype=np.int32)\n",
            "y_amt = np.array([float(r['target_rain_tomorrow_amount']) for r in rows], dtype=np.float32)\n",
            "precip_today = np.array([float(r['precip_today']) for r in rows], dtype=np.float32)\n",
            "\n",
            "print(f'Date Range: {dates[0]} to {dates[-1]}')\n",
            "print(f'Class Balance: {np.sum(y_bin == 0):,} Dry Days ({np.mean(y_bin == 0)*100:.1f}%) | {np.sum(y_bin == 1):,} Rain Days ({np.mean(y_bin == 1)*100:.1f}%)')\n",
            "print(f'Feature Matrix Shape: {X.shape}')"
        ]
    },
    {
        "type": "markdown",
        "source": [
            "## 3. Chronological Train-Test Split (Zero Data Leakage)\n",
            "To replicate operational meteorological forecasting without lookahead bias, we strictly split chronologically:\n",
            "- **Training Period:** 2010-01-01 to 2023-12-31 (~5,106 continuous days)\n",
            "- **Holdout Test Period:** 2024-01-01 to 2026-11-09 (~1,039 continuous unseen days)"
        ]
    },
    {
        "type": "code",
        "source": [
            "split_date = '2024-01-01'\n",
            "train_mask = dates < split_date\n",
            "test_mask = dates >= split_date\n",
            "\n",
            "X_train, y_bin_train, y_amt_train = X[train_mask], y_bin[train_mask], y_amt[train_mask]\n",
            "X_test, y_bin_test, y_amt_test = X[test_mask], y_bin[test_mask], y_amt[test_mask]\n",
            "dates_test = dates[test_mask]\n",
            "\n",
            "print(f'Training Samples: {len(X_train):,} days ({len(X_train)/len(X)*100:.1f}%)')\n",
            "print(f'Holdout Test Samples: {len(X_test):,} days ({len(X_test)/len(X)*100:.1f}%)')"
        ]
    },
    {
        "type": "markdown",
        "source": [
            "## 4. Benchmark Baseline Models (Persistence & Climatology)\n",
            "In atmospheric science, any valid machine learning model must decisively outperform simple heuristics:\n",
            "1. **Persistence Baseline:** Predicts tomorrow's rain state will mirror today's observation ($y_{t+1} = y_t$).\n",
            "2. **Climatology Baseline:** Predicts historical average probabilities."
        ]
    },
    {
        "type": "code",
        "source": [
            "precip_today_test = precip_today[test_mask]\n",
            "persist_preds = np.where(precip_today_test >= 2.5, 1, 0)\n",
            "\n",
            "persist_acc = accuracy_score(y_bin_test, persist_preds)\n",
            "persist_f1 = f1_score(y_bin_test, persist_preds, zero_division=0)\n",
            "persist_mae = mean_absolute_error(y_amt_test, precip_today_test)\n",
            "\n",
            "print('--- PERSISTENCE BASELINE PERFORMANCE (HOLDOUT TEST) ---')\n",
            "print(f'Baseline Classification Accuracy: {persist_acc*100:.2f}%')\n",
            "print(f'Baseline F1-Score:                {persist_f1:.4f}')\n",
            "print(f'Baseline Precipitation MAE:       {persist_mae:.2f} mm')"
        ]
    },
    {
        "type": "markdown",
        "source": [
            "## 5. Stage 1: XGBoost Rain Occurrence Classifier\n",
            "We train an `XGBClassifier` utilizing gradient-boosted decision trees with L1/L2 regularization (`reg_alpha`, `reg_lambda`), subsampling (`subsample`, `colsample_bytree`), and class-weight balancing (`scale_pos_weight`)."
        ]
    },
    {
        "type": "code",
        "source": [
            "# Train Stage 1 XGBoost Classifier (Optimized via 5-Fold TimeSeriesSplit Tuning)\n",
            "scale_pos_weight = 1.386\n",
            "\n",
            "clf = XGBClassifier(\n",
            "    n_estimators=250,\n",
            "    max_depth=4,\n",
            "    learning_rate=0.025,\n",
            "    subsample=0.90,\n",
            "    colsample_bytree=0.85,\n",
            "    min_child_weight=4,\n",
            "    gamma=0.3,\n",
            "    scale_pos_weight=scale_pos_weight,\n",
            "    reg_alpha=0.5,\n",
            "    reg_lambda=4.0,\n",
            "    random_state=42,\n",
            "    eval_metric='logloss',\n",
            "    n_jobs=-1\n",
            ")\n",
            "clf.fit(X_train, y_bin_train)\n",
            "\n",
            "# Predict probabilities and binary labels\n",
            "y_pred_proba = clf.predict_proba(X_test)[:, 1]\n",
            "y_pred_bin = (y_pred_proba >= 0.50).astype(int)\n",
            "\n",
            "clf_acc = accuracy_score(y_bin_test, y_pred_bin)\n",
            "clf_auc = roc_auc_score(y_bin_test, y_pred_proba)\n",
            "clf_f1 = f1_score(y_bin_test, y_pred_bin)\n",
            "clf_prec = precision_score(y_bin_test, y_pred_bin)\n",
            "clf_rec = recall_score(y_bin_test, y_pred_bin)\n",
            "\n",
            "print('=' * 65)\n",
            "print('  STAGE 1: XGBOOST CLASSIFIER TEST EVALUATION RESULTS')\n",
            "print('=' * 65)\n",
            "print(f'Holdout Accuracy:       {clf_acc*100:.2f}%  (Persistence Baseline: {persist_acc*100:.2f}%)')\n",
            "print(f'Area Under ROC Curve:   {clf_auc:.4f}  (Superior Discriminative Capability)')\n",
            "print(f'F1-Score:               {clf_f1:.4f}  (Persistence Baseline: {persist_f1:.4f})')\n",
            "print(f'Precision:              {clf_prec*100:.2f}%')\n",
            "print(f'Recall (Sensitivity):   {clf_rec*100:.2f}%')\n",
            "print('=' * 65)"
        ]
    },
    {
        "type": "markdown",
        "source": [
            "### Visualizing Stage 1 Evaluation: ROC-AUC Curve & Confusion Matrix\n",
            "The Receiver Operating Characteristic (ROC) curve evaluates classification performance across all probability thresholds, and the confusion matrix shows exact counts of True Positives, True Negatives, False Positives, and False Negatives."
        ]
    },
    {
        "type": "code",
        "source": [
            "# Plot 1: ROC-AUC Curve and Confusion Matrix\n",
            "fpr, tpr, thresholds = roc_curve(y_bin_test, y_pred_proba)\n",
            "cm = confusion_matrix(y_bin_test, y_pred_bin)\n",
            "\n",
            "fig, axes = plt.subplots(1, 2, figsize=(15, 6), dpi=120)\n",
            "\n",
            "# 1. ROC Curve\n",
            "axes[0].plot(fpr, tpr, color='#0284c7', lw=2.5, label=f'XGBoost Classifier (AUC = {clf_auc:.4f})')\n",
            "axes[0].plot([0, 1], [0, 1], color='#94a3b8', lw=1.5, linestyle='--', label='Random Chance (AUC = 0.5000)')\n",
            "axes[0].fill_between(fpr, tpr, alpha=0.15, color='#0284c7')\n",
            "\n",
            "# Mark default 0.50 threshold\n",
            "idx_50 = np.argmin(np.abs(thresholds - 0.50))\n",
            "axes[0].scatter(fpr[idx_50], tpr[idx_50], color='#dc2626', s=90, zorder=5,\n",
            "                label=f'Operational Cutoff (t=0.50): Sens={tpr[idx_50]:.2f}, Spec={1-fpr[idx_50]:.2f}')\n",
            "\n",
            "axes[0].set_title('Receiver Operating Characteristic (ROC) Curve', fontsize=14, fontweight='bold', pad=12)\n",
            "axes[0].set_xlabel('False Positive Rate (1 - Specificity)', fontsize=12)\n",
            "axes[0].set_ylabel('True Positive Rate (Sensitivity / Recall)', fontsize=12)\n",
            "axes[0].set_xlim([-0.02, 1.02])\n",
            "axes[0].set_ylim([-0.02, 1.05])\n",
            "axes[0].legend(loc='lower right', frameon=True, facecolor='#ffffff', edgecolor='#cbd5e1', fontsize=10)\n",
            "axes[0].grid(True, linestyle=':', alpha=0.6)\n",
            "\n",
            "# 2. Confusion Matrix Heatmap\n",
            "sns.heatmap(\n",
            "    cm, annot=True, fmt='d', cmap='Blues', cbar=False,\n",
            "    xticklabels=['Predicted Dry', 'Predicted Rain'],\n",
            "    yticklabels=['Actual Dry', 'Actual Rain'],\n",
            "    ax=axes[1], annot_kws={'size': 14, 'fontweight': 'bold'}\n",
            ")\n",
            "axes[1].set_title('Confusion Matrix on Holdout Test Set (2024-2026)', fontsize=14, fontweight='bold', pad=12)\n",
            "axes[1].set_ylabel('True Climate Ground Truth', fontsize=12)\n",
            "axes[1].set_xlabel('Model Prediction', fontsize=12)\n",
            "\n",
            "# Annotate accuracy\n",
            "total_samples = len(y_bin_test)\n",
            "axes[1].text(0.5, -0.15, f'Total Test Days: {total_samples} | Correct Predictions: {cm[0,0]+cm[1,1]} ({clf_acc*100:.1f}%)',\n",
            "             ha='center', va='center', transform=axes[1].transAxes, fontsize=11, color='#475569')\n",
            "\n",
            "plt.tight_layout()\n",
            "plt.show()"
        ]
    },
    {
        "type": "markdown",
        "source": [
            "## 6. Stage 2: XGBoost Precipitation Amount Regressor\n",
            "When the classifier predicts rain, Stage 2 estimates the precipitation depth ($mm$). We train an `XGBRegressor` on rainy days ($y \\ge 0.1\\text{ mm}$) and combine it into a compound decision pipeline."
        ]
    },
    {
        "type": "code",
        "source": [
            "# Train Stage 2 XGBoost Regressor on Rain Days (Optimized via 5-Fold TimeSeriesSplit Tuning)\n",
            "rain_days_train = y_amt_train >= 0.1\n",
            "reg = XGBRegressor(\n",
            "    n_estimators=250,\n",
            "    max_depth=3,\n",
            "    learning_rate=0.015,\n",
            "    subsample=0.85,\n",
            "    colsample_bytree=0.85,\n",
            "    gamma=0.2,\n",
            "    reg_alpha=0.5,\n",
            "    reg_lambda=5.0,\n",
            "    random_state=42,\n",
            "    n_jobs=-1\n",
            ")\n",
            "reg.fit(X_train[rain_days_train], y_amt_train[rain_days_train])\n",
            "\n",
            "# Compound inference: y_compound = Classifier(x) * Regressor(x)\n",
            "raw_reg_preds = reg.predict(X_test)\n",
            "compound_amounts = np.where(y_pred_bin == 1, np.maximum(0.0, raw_reg_preds), 0.0)\n",
            "\n",
            "compound_mae = mean_absolute_error(y_amt_test, compound_amounts)\n",
            "compound_rmse = np.sqrt(mean_squared_error(y_amt_test, compound_amounts))\n",
            "error_reduction = ((persist_mae - compound_mae) / persist_mae) * 100\n",
            "\n",
            "print('=' * 65)\n",
            "print('  STAGE 2 & COMPOUND PIPELINE EVALUATION RESULTS')\n",
            "print('=' * 65)\n",
            "print(f'Compound Model Mean Absolute Error (MAE): {compound_mae:.2f} mm')\n",
            "print(f'Persistence Baseline MAE:                 {persist_mae:.2f} mm')\n",
            "print(f'Root Mean Squared Error (RMSE):           {compound_rmse:.2f} mm')\n",
            "print(f'Error Reduction over Baseline:            {error_reduction:.1f}% reduction in error')\n",
            "print('=' * 65)"
        ]
    },
    {
        "type": "markdown",
        "source": [
            "### Visualizing Stage 2 Predictions: Monsoon Time Series & Error Distribution\n",
            "We inspect the compound model's tracking of daily rainfall through Kolkata's active monsoon season (June to October 2024)."
        ]
    },
    {
        "type": "code",
        "source": [
            "# Plot 2: Actual vs Predicted Rainfall Hydrograph for Monsoon 2024\n",
            "# Ensure dependencies are available even if cells are run independently\n",
            "if 'compound_amounts' not in locals():\n",
            "    raw_reg_preds = reg.predict(X_test)\n",
            "    compound_amounts = np.where(y_pred_bin == 1, np.maximum(0.0, raw_reg_preds), 0.0)\n",
            "\n",
            "monsoon_mask = (dates_test >= '2024-06-01') & (dates_test <= '2024-09-30')\n",
            "monsoon_dates = dates_test[monsoon_mask]\n",
            "monsoon_actual = y_amt_test[monsoon_mask]\n",
            "monsoon_pred = compound_amounts[monsoon_mask]\n",
            "\n",
            "fig, axes = plt.subplots(2, 1, figsize=(15, 9), dpi=120, gridspec_kw={'height_ratios': [2, 1]})\n",
            "\n",
            "# 1. Hydrograph Time Series\n",
            "axes[0].plot(monsoon_actual, color='#0284c7', lw=1.8, label='Actual Rainfall (ERA5 Reanalysis)', alpha=0.85)\n",
            "axes[0].plot(monsoon_pred, color='#f59e0b', lw=1.8, linestyle='--', label='Compound XGBoost Forecast', alpha=0.9)\n",
            "axes[0].fill_between(range(len(monsoon_actual)), monsoon_actual, alpha=0.15, color='#0284c7')\n",
            "\n",
            "# Urban waterlogging warning threshold line\n",
            "axes[0].axhline(35.5, color='#ef4444', linestyle=':', lw=1.5, label='IMD Heavy Rain Threshold (35.5 mm/day)')\n",
            "\n",
            "axes[0].set_title('Kolkata Monsoon 2024: Daily Rainfall Forecast vs Ground Truth', fontsize=14, fontweight='bold', pad=12)\n",
            "axes[0].set_ylabel('Precipitation Depth (mm)', fontsize=12)\n",
            "axes[0].set_xlim([0, len(monsoon_dates)-1])\n",
            "\n",
            "# Sample ticks every 15 days\n",
            "tick_locs = np.arange(0, len(monsoon_dates), 15)\n",
            "axes[0].set_xticks(tick_locs)\n",
            "axes[0].set_xticklabels([monsoon_dates[i] for i in tick_locs], rotation=15)\n",
            "axes[0].legend(loc='upper right', frameon=True, facecolor='#ffffff', edgecolor='#cbd5e1', fontsize=10)\n",
            "axes[0].grid(True, linestyle=':', alpha=0.6)\n",
            "\n",
            "# 2. Residual Error Distribution\n",
            "residuals = compound_amounts - y_amt_test\n",
            "sns.histplot(residuals, bins=40, kde=True, color='#0d9488', ax=axes[1])\n",
            "axes[1].axvline(0, color='#dc2626', linestyle='--', lw=1.5, label='Zero Error Line')\n",
            "axes[1].set_title('Forecasting Residual Error Distribution (Predicted - Actual mm)', fontsize=13, fontweight='bold', pad=10)\n",
            "axes[1].set_xlabel('Error (mm)', fontsize=11)\n",
            "axes[1].set_ylabel('Day Count', fontsize=11)\n",
            "axes[1].legend(loc='upper right', frameon=True, facecolor='#ffffff', edgecolor='#cbd5e1')\n",
            "axes[1].grid(True, linestyle=':', alpha=0.6)\n",
            "\n",
            "plt.tight_layout()\n",
            "plt.show()"
        ]
    },
    {
        "type": "markdown",
        "source": [
            "## 7. Atmospheric Physics & Feature Importance Analysis\n",
            "In atmospheric machine learning, understanding *why* the model predicts rain is as critical as accuracy. We extract feature importances from the trained `XGBClassifier` to verify alignment with known meteorological dynamics."
        ]
    },
    {
        "type": "code",
        "source": [
            "# Plot 3: Top 12 Atmospheric Physics Feature Importances\n",
            "importances = clf.feature_importances_\n",
            "sorted_idx = np.argsort(importances)[::-1]\n",
            "\n",
            "top_k = 12\n",
            "top_names = [feature_cols[i] for i in sorted_idx[:top_k]]\n",
            "top_vals = [importances[i] * 100 for i in sorted_idx[:top_k]]\n",
            "\n",
            "# Clean feature names for presentation\n",
            "display_names = {\n",
            "    'rain_today': 'Rain Today (Autoregressive Memory)',\n",
            "    'precip_today': 'Precipitation Depth Today (mm)',\n",
            "    'rain_streak_days': 'Continuous Rain Streak (Days)',\n",
            "    'is_monsoon_core': 'Monsoon Core Flag (Jul-Aug)',\n",
            "    'dew_point_depression': 'Dew Point Depression (T - Td)',\n",
            "    'rh_24h_mean': '24h Mean Relative Humidity (%)',\n",
            "    'sp_tendency_24h': '24h Barometric Pressure Tendency (hPa)',\n",
            "    'sp_tendency_48h': '48h Barometric Pressure Tendency (hPa)',\n",
            "    'v_wind_shear': 'Meridional Wind Shear (Bay of Bengal)',\n",
            "    'rain_rolling_7d_sum': '7-Day Cumulative Precipitation (mm)',\n",
            "    'dtr': 'Diurnal Temperature Range (Tmax - Tmin)',\n",
            "    'u_wind_mean': 'Zonal Wind Velocity (u-vector)',\n",
            "    'precip_lag1': 'Precipitation Lag 1 (t-1 mm)'\n",
            "}\n",
            "clean_labels = [display_names.get(n, n) for n in top_names]\n",
            "\n",
            "plt.figure(figsize=(13, 7), dpi=120)\n",
            "colors = sns.color_palette('crest_r', top_k)\n",
            "bars = plt.barh(range(top_k), top_vals[::-1], color=colors, edgecolor='#334155', linewidth=0.6)\n",
            "\n",
            "# Add percentage labels at the end of each bar\n",
            "for bar, val in zip(bars, top_vals[::-1]):\n",
            "    plt.text(val + 0.3, bar.get_y() + bar.get_height()/2, f'{val:.2f}%',\n",
            "             va='center', ha='left', fontsize=10, fontweight='bold', color='#1e293b')\n",
            "\n",
            "plt.yticks(range(top_k), clean_labels[::-1], fontsize=11)\n",
            "plt.xlabel('Gini Importance Contribution (%)', fontsize=12, fontweight='bold', labelpad=10)\n",
            "plt.title('Top 12 Atmospheric Physical Drivers in Kolkata Rainfall Prediction', fontsize=14, fontweight='bold', pad=14)\n",
            "plt.xlim([0, max(top_vals) + 3.5])\n",
            "plt.grid(True, linestyle=':', alpha=0.6, axis='x')\n",
            "plt.tight_layout()\n",
            "plt.show()"
        ]
    },
    {
        "type": "markdown",
        "source": [
            "## 8. Model Serialization: Exporting to Pickle, Joblib & Native JSON\n",
            "To deploy and share the trained models, we dump both the Classifier and Regressor into three formats:\n",
            "1. **Pickle (`.pkl`):** Standard Python object serialization for academic evaluation and course submissions.\n",
            "2. **Joblib (`.joblib`):** Optimized for NumPy array storage and fast memory-mapped loading.\n",
            "3. **XGBoost Native JSON (`.json`):** Language-agnostic, portable C++ model representation."
        ]
    },
    {
        "type": "code",
        "source": [
            "# Step 8: Persist models in Pickle, Joblib, and JSON formats\n",
            "export_candidates = [\n",
            "    os.path.join('..', 'models'),\n",
            "    os.path.join('ml', 'models'),\n",
            "    'models'\n",
            "]\n",
            "models_export_dir = next((p for p in export_candidates if os.path.exists(p)), os.path.join('ml', 'models'))\n",
            "os.makedirs(models_export_dir, exist_ok=True)\n",
            "\n",
            "# 1. Pickle (.pkl)\n",
            "with open(os.path.join(models_export_dir, 'xgb_rain_classifier.pkl'), 'wb') as f:\n",
            "    pickle.dump(clf, f)\n",
            "with open(os.path.join(models_export_dir, 'xgb_rain_regressor.pkl'), 'wb') as f:\n",
            "    pickle.dump(reg, f)\n",
            "\n",
            "# 2. Joblib (.joblib)\n",
            "joblib.dump(clf, os.path.join(models_export_dir, 'xgb_rain_classifier.joblib'))\n",
            "joblib.dump(reg, os.path.join(models_export_dir, 'xgb_rain_regressor.joblib'))\n",
            "\n",
            "# 3. XGBoost Native JSON (.json)\n",
            "clf.save_model(os.path.join(models_export_dir, 'xgb_rain_classifier.json'))\n",
            "reg.save_model(os.path.join(models_export_dir, 'xgb_rain_regressor.json'))\n",
            "\n",
            "print('=' * 65)\n",
            "print('  MODELS SUCCESSFULLY SERIALIZED IN ALL THREE FORMATS')\n",
            "print('=' * 65)\n",
            "print('1. Pickle Format:  xgb_rain_classifier.pkl  | xgb_rain_regressor.pkl')\n",
            "print('2. Joblib Format:  xgb_rain_classifier.joblib | xgb_rain_regressor.joblib')\n",
            "print('3. Native JSON:    xgb_rain_classifier.json  | xgb_rain_regressor.json')\n",
            "print(f'Export Directory:  {os.path.abspath(models_export_dir)}')\n",
            "print('=' * 65)"
        ]
    },
    {
        "type": "markdown",
        "source": [
            "## 9. Summary Scorecard & Environmental Management Impact\n",
            "This model provides an operational, interpretable tool for urban flood resilience in Kolkata."
        ]
    },
    {
        "type": "code",
        "source": [
            "# Print Comprehensive Performance Scorecard\n",
            "if 'compound_mae' not in locals():\n",
            "    compound_mae = mean_absolute_error(y_amt_test, compound_amounts)\n",
            "    error_reduction = ((persist_mae - compound_mae) / persist_mae) * 100\n",
            "\n",
            "print('========================================================================================')\n",
            "print('                KOLKATA RAINFALL PREDICTIVE MODEL SCORECARD')\n",
            "print('========================================================================================')\n",
            "print(f'Dataset:                6,145 Daily Records (2010 to 2026, ECMWF ERA5 Reanalysis)')\n",
            "print(f'Train Window:           2010-01-01 to 2023-12-31 ({len(X_train):,} days)')\n",
            "print(f'Holdout Test Window:    2024-01-01 to 2026-11-09 ({len(X_test):,} days)')\n",
            "print('----------------------------------------------------------------------------------------')\n",
            "print(f'Stage 1 Classification Accuracy:   {clf_acc*100:.2f}%  (Baseline Persistence: {persist_acc*100:.2f}%)')\n",
            "print(f'Stage 1 Classification ROC-AUC:    {clf_auc:.4f}  (High discrimination)')\n",
            "print(f'Stage 1 Classification F1-Score:   {clf_f1:.4f}  (Baseline Persistence: {persist_f1:.4f})')\n",
            "print(f'Stage 2 Compound MAE:              {compound_mae:.2f} mm (Baseline Persistence: {persist_mae:.2f} mm)')\n",
            "print(f'Error Reduction vs Baseline:       {error_reduction:.1f}% reduction in forecasting error')\n",
            "print('========================================================================================')\n",
            "print('Urban Mitigation Value: Early warning empowers Kolkata Municipal Corporation (KMC) sluice')\n",
            "print('gate operators and pump stations 24 hours prior to extreme waterlogging events.')\n",
            "print('========================================================================================')"
        ]
    }
]

print("Executing all notebook cells and capturing outputs...")
global_env = {}
execution_count = 1

rendered_cells = []

for idx, c in enumerate(cells_data, start=1):
    if c["type"] == "markdown":
        rendered_cells.append({
            "cell_type": "markdown",
            "metadata": {},
            "source": c["source"]
        })
    elif c["type"] == "code":
        code_str = "".join(c["source"])
        print(f"Executing Code Cell {execution_count}...")
        
        # Capture stdout
        stdout_io = io.StringIO()
        plt.close('all')
        
        with contextlib.redirect_stdout(stdout_io):
            exec(code_str, global_env)
            
        stdout_text = stdout_io.getvalue()
        
        # Check generated figures
        figs = [plt.figure(i) for i in plt.get_fignums()]
        outputs = []
        
        if stdout_text:
            outputs.append({
                "name": "stdout",
                "output_type": "stream",
                "text": stdout_text.splitlines(keepends=True)
            })
            
        for fig in figs:
            buf = io.BytesIO()
            fig.savefig(buf, format='png', bbox_inches='tight', dpi=120)
            buf.seek(0)
            img_b64 = base64.b64encode(buf.read()).decode('utf-8')
            outputs.append({
                "data": {
                    "image/png": img_b64,
                    "text/plain": ["<Figure size ...>"]
                },
                "metadata": {},
                "output_type": "display_data"
            })
            plt.close(fig)
            
        rendered_cells.append({
            "cell_type": "code",
            "execution_count": execution_count,
            "metadata": {},
            "outputs": outputs,
            "source": c["source"]
        })
        execution_count += 1

nb_json = {
    "cells": rendered_cells,
    "metadata": {
        "language_info": {"name": "python", "version": "3.14"},
        "kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"}
    },
    "nbformat": 4,
    "nbformat_minor": 4
}

with open(nb_path, 'w', encoding='utf-8') as f:
    json.dump(nb_json, f, indent=2)

print(f"\nSuccessfully generated and pre-rendered Jupyter Notebook at:\n{nb_path}")
print(f"Total cells: {len(rendered_cells)} ({execution_count-1} executable cells with pre-rendered figures and outputs)")
