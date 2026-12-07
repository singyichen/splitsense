"""訓練過程的三種曲線，給簡報「模型訓練」一章用。

    uv run python scripts/run_training_curves.py

1. **梯度提升樹的迭代曲線**：本專題唯一一輪一輪訓練的模型（每一輪加一棵樹）。
   用最佳參數、關掉 early stopping 跑滿 300 輪，逐輪記錄訓練與驗證的 log loss
   與驗證集 `Recall@10%`。另外照正式設定（early stopping 開著）重訓一次，記下
   它停在第幾輪。
2. **學習曲線**：訓練題目用 10%／25%／50%／75%／100%，字詞統計與語意向量各自
   重訓，看驗證集 `Recall@10%` 怎麼變。
3. **C 的驗證曲線**：字詞統計 ＋ 邏輯迴歸的 12 組格線重跑一次 GridSearchCV，
   留下每個 C 的 CV 平均與標準差（研究規格 8.4.1 只記了 4 個格點）。

驗證一律用 **val split**（主實驗沒用到它，只在 train 內做 CV、最後看 test），
所以這裡的曲線不碰 test。所有訓練資料都是 hard 範圍、疊 5 個 reveal seed，與
`run_models.py` 相同；分數都是 5 個 reveal seed 各算一次再取平均。

輸出寫到 artifacts/models/training_curves/（不進版控）。
"""

from __future__ import annotations

import json
import sys
import time

import numpy as np
import pandas as pd
from sklearn.metrics import log_loss

from splitsense import config as cfg
from splitsense.data import build_items, load_annotations
from splitsense.embeddings import build_embed_matrix, load_or_build
from splitsense.features import build_matrix, fit_tfidf
from splitsense.models import (
    LOGREG_GRID,
    embed_logreg_pipeline,
    gb_pipeline,
    iter_reveal_rows,
    logreg_pipeline,
    recall_at_budget,
    stack_reveal_seeds,
    stack_reveal_seeds_embed,
    tune,
)
from splitsense.reveal import build_reveal_manifest
from splitsense.split import build_split_manifest

FRACTIONS = (0.10, 0.25, 0.50, 0.75, 1.00)
SUBSAMPLE_SEED = 20261207
GB_MAX_ITER = 300


def best_params() -> dict:
    path = cfg.ARTIFACTS_DIR / "models" / "best_params.json"
    raw = json.loads(path.read_text())["models"]

    def parse(v: str):
        if v == "None":
            return None
        try:
            return int(v)
        except ValueError:
            return float(v)

    return {
        name: {k: (v if k.endswith("__scale") else parse(v)) for k, v in m["best_params"].items()}
        for name, m in raw.items()
    }


def mean_recall(y_by_seed: list[np.ndarray], s_by_seed: list[np.ndarray]) -> tuple[float, float]:
    vals = [recall_at_budget(y, s) for y, s in zip(y_by_seed, s_by_seed, strict=True)]
    return float(np.mean(vals)), float(np.std(vals))


def gb_iterations(items, manifests, train_ids, val_ids, params, out_dir) -> None:
    print("\n[curves] 1／3 梯度提升樹迭代曲線…")
    vectorizer = fit_tfidf(items.loc[items["item_id"].isin(train_ids), "text"])
    train = stack_reveal_seeds(items, manifests, train_ids, vectorizer, hard_only=True)
    text_by_id = items.set_index("item_id")["text"]
    val_blocks = [
        (build_matrix(text_by_id.loc[r["item_id"]].reset_index(drop=True), r, vectorizer),
         r["z"].to_numpy())
        for r in iter_reveal_rows(manifests, val_ids, hard_only=True)
    ]

    gb = params["Gradient Boosting"]
    pipe = gb_pipeline().set_params(**gb, clf__early_stopping=False, clf__max_iter=GB_MAX_ITER)
    started = time.time()
    pipe.fit(train.X, train.y)
    svd, clf = pipe.named_steps["svd"], pipe.named_steps["clf"]
    x_train = svd.transform(train.X)
    x_val = [(svd.transform(X), y) for X, y in val_blocks]
    y_val_all = np.concatenate([y for _, y in x_val])
    x_val_all = np.vstack([X for X, _ in x_val])

    rows = []
    stages_train = clf.staged_predict_proba(x_train)
    stages_val = clf.staged_predict_proba(x_val_all)
    stages_seed = [clf.staged_predict_proba(X) for X, _ in x_val]
    for i, (p_tr, p_va) in enumerate(zip(stages_train, stages_val, strict=True), start=1):
        seed_scores = [next(g)[:, 1] for g in stages_seed]
        r_mean, r_std = mean_recall([y for _, y in x_val], seed_scores)
        rows.append(
            {
                "iteration": i,
                "train_log_loss": log_loss(train.y, p_tr[:, 1]),
                "val_log_loss": log_loss(y_val_all, p_va[:, 1]),
                "val_recall_at_10": r_mean,
                "val_recall_at_10_std": r_std,
            }
        )
    curve = pd.DataFrame(rows)
    curve.to_csv(out_dir / "gb_iterations.csv", index=False)

    # 正式設定：early stopping 開著（sklearn 內部從訓練 row 切 10% 當驗證）
    prod = gb_pipeline().set_params(**gb)
    prod.fit(train.X, train.y)
    n_iter = int(prod.named_steps["clf"].n_iter_)
    best = curve.loc[curve["val_log_loss"].idxmin()]
    summary = {
        "production_n_iter": n_iter,
        "val_log_loss_min_iteration": int(best["iteration"]),
        "val_log_loss_min": float(best["val_log_loss"]),
        "seconds": round(time.time() - started, 1),
    }
    (out_dir / "gb_iterations_summary.json").write_text(json.dumps(summary, indent=2))
    print(f"[curves] 正式設定 early stopping 停在第 {n_iter} 輪")
    print(f"[curves] 驗證 log loss 最低在第 {summary['val_log_loss_min_iteration']} 輪"
          f"（{summary['val_log_loss_min']:.4f}）")
    for it in (1, 10, 25, 50, 100, 200, 300):
        r = curve.loc[it - 1]
        print(f"  第 {it:>3} 輪：train {r.train_log_loss:.4f}、val {r.val_log_loss:.4f}、"
              f"val R@10% {r.val_recall_at_10 * 100:.1f}")


def learning_curve(items, manifests, train_ids, val_ids, params, store, out_dir) -> None:
    print("\n[curves] 2／3 學習曲線…")
    rng = np.random.default_rng(SUBSAMPLE_SEED)
    ordered = np.array(sorted(train_ids))
    rng.shuffle(ordered)
    text_by_id = items.set_index("item_id")["text"]
    val_rows = list(iter_reveal_rows(manifests, val_ids, hard_only=True))
    y_val = [r["z"].to_numpy() for r in val_rows]

    rows = []
    for frac in FRACTIONS:
        subset = set(ordered[: int(round(frac * len(ordered)))])
        # TF-IDF 詞彙也只用這一份子集決定，才是「只有這麼多資料」的情境
        vec = fit_tfidf(items.loc[items["item_id"].isin(subset), "text"])
        tr = stack_reveal_seeds(items, manifests, subset, vec, hard_only=True)
        lr = logreg_pipeline().set_params(**params["Logistic Regression"]).fit(tr.X, tr.y)
        scores = [
            lr.predict_proba(
                build_matrix(text_by_id.loc[r["item_id"]].reset_index(drop=True), r, vec)
            )[:, 1]
            for r in val_rows
        ]
        m, s = mean_recall(y_val, scores)
        rows.append({"model": "TF-IDF + LR", "fraction": frac, "train_items": len(subset),
                     "train_rows": tr.X.shape[0], "val_recall_at_10": m, "val_recall_at_10_std": s})
        print(f"  TF-IDF {frac:>4.0%}：{len(subset):>6,} 題，"
              f"val R@10% {m * 100:.1f} ± {s * 100:.1f}")

        if store is not None:
            etr = stack_reveal_seeds_embed(manifests, subset, store, hard_only=True)
            pipe = embed_logreg_pipeline(store.dimension).set_params(**params["BGE-M3 + LR"])
            pipe.fit(etr.X, etr.y)
            escores = [pipe.predict_proba(build_embed_matrix(r, store))[:, 1] for r in val_rows]
            m, s = mean_recall(y_val, escores)
            rows.append({"model": "BGE-M3 + LR", "fraction": frac, "train_items": len(subset),
                         "train_rows": etr.X.shape[0], "val_recall_at_10": m,
                         "val_recall_at_10_std": s})
            print(f"  BGE-M3 {frac:>4.0%}：{len(subset):>6,} 題，"
                  f"val R@10% {m * 100:.1f} ± {s * 100:.1f}")
    pd.DataFrame(rows).to_csv(out_dir / "learning_curve.csv", index=False)


def c_curve(items, manifests, train_ids, out_dir) -> None:
    print("\n[curves] 3／3 C 的驗證曲線…")
    vectorizer = fit_tfidf(items.loc[items["item_id"].isin(train_ids), "text"])
    train = stack_reveal_seeds(items, manifests, train_ids, vectorizer, hard_only=True)
    search = tune(logreg_pipeline(), LOGREG_GRID, train)
    res = pd.DataFrame(search.cv_results_)
    out = pd.DataFrame(
        {
            "C": res["param_clf__C"].astype(float),
            # None 進 cv_results_ 會變成 masked 值，astype(str) 會印成 nan
            "class_weight": res["param_clf__class_weight"].map(
                lambda v: "balanced" if v == "balanced" else "None"
            ),
            "cv_recall_at_10": res["mean_test_score"],
            "cv_recall_at_10_std": res["std_test_score"],
            "rank": res["rank_test_score"],
        }
    ).sort_values(["class_weight", "C"])
    out.to_csv(out_dir / "c_validation_curve.csv", index=False)
    for _, r in out.iterrows():
        print(f"  C={r.C:<6} class_weight={r.class_weight:<8} "
              f"CV R@10% {r.cv_recall_at_10 * 100:.2f} ± {r.cv_recall_at_10_std * 100:.2f}"
              f"（第 {r['rank']} 名）")


def main() -> int:
    out_dir = cfg.ARTIFACTS_DIR / "models" / "training_curves"
    out_dir.mkdir(parents=True, exist_ok=True)

    table = build_items(load_annotations())
    split = build_split_manifest(table)
    train_ids = set(split.loc[split["split"] == "train", "item_id"])
    val_ids = set(split.loc[split["split"] == "val", "item_id"])
    manifests = {s: build_reveal_manifest(table, seed=s) for s in cfg.REVEAL_SEEDS}
    params = best_params()

    try:
        store, _ = load_or_build(
            table.items["item_id"], table.items["text"], revision=cfg.EMBED_MODEL_REVISION
        )
    except ImportError:
        print("[curves] 沒有 embedding 快取、也沒裝 embed extra：學習曲線只畫字詞統計")
        store = None

    gb_iterations(table.items, manifests, train_ids, val_ids, params, out_dir)
    learning_curve(table.items, manifests, train_ids, val_ids, params, store, out_dir)
    c_curve(table.items, manifests, train_ids, out_dir)
    print(f"\n[curves] 寫到 {out_dir}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
