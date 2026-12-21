// 期末簡報 deck（content-present v0.3）。來源：docs/30-presentation.mdx。
// 對象是老師與同學：一頁一個重點、白話用詞、術語第一次出現時附中文說明。
// 數字一律取自研究規格第 8 章；逐 seed 配對差取自 artifacts/models/per_seed_r10_hard.csv。
// 講稿在 slides/30-presentation.講稿.md，匯出時會寫進 PPTX 的備忘稿。
// 匯出 PDF／PPTX：uv run --no-project --with playwright --with python-pptx python scripts/export_deck.py

import { Fragment, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { CustomSlideProps, Deck } from "@/lib/decks";
import { DGAP, DS } from "@/components/deck/scale";
import { dkt } from "@/components/deck/theme";
import { Chart, Kpi } from "@/components/deck/blocks";
import { Lock } from "lucide-react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { C as DC } from "@notes/components/lib/node-diagram";
import ExperimentArchitecture from "@notes/components/experiment-architecture";
import ReviewRoutingFlow from "@notes/components/review-routing-flow";

// 投影片上的分式一律用 KaTeX 排成上下分式，不用「÷」。中文放在 \text{} 裡。
// 中文字用簡報字型，避免落到系統襯線字。
const TEX_CSS = `.tex-tc .katex .text{font-family:"Noto Sans TC","PingFang TC",sans-serif}`;
function Tex({ tex }: { tex: string }) {
  return (
    <span className="tex-tc" style={{ display: "inline-block", lineHeight: "normal" }}>
      <style>{TEX_CSS}</style>
      <span dangerouslySetInnerHTML={{ __html: katex.renderToString(tex, { throwOnError: false }) }} />
    </span>
  );
}

// ── 嵌入筆記元件：量自然尺寸後等比縮放到可用區（可放大，上限 maxScale）──────
// 筆記元件是為 ~700px 版心設計的；投影片 1600×900 下原尺寸太小，FitToArea 只縮不放。
// 比例由量測得出、不寫死；縮覽（live=false）不掛真元件，避免 button 嵌 button 與效能問題。
function Fit({
  w,
  h,
  base = 720,
  maxScale = 1.7,
  live,
  dark,
  label,
  children,
}: {
  w: number;
  h: number;
  base?: number;
  maxScale?: number;
  live: boolean;
  dark: boolean;
  label: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [nat, setNat] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setNat((p) => (Math.abs(p - el.scrollHeight) > 1 ? el.scrollHeight : p));
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [live]);
  const c = dkt(dark);
  if (!live) {
    return (
      <div
        style={{
          width: w,
          height: h,
          borderRadius: 12,
          background: c.sunken,
          border: `1px dashed ${c.border}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: c.muted,
          fontSize: DS.small,
          flex: "none",
        }}
      >
        {label}
      </div>
    );
  }
  const s = nat > 0 ? Math.min(w / base, h / nat, maxScale) : 1;
  return (
    <div style={{ width: w, height: h, position: "relative", flex: "none", overflow: "hidden" }}>
      <div
        ref={ref}
        style={{
          position: "absolute",
          width: base,
          left: (w - base * s) / 2,
          top: nat > 0 ? Math.max(0, (h - nat * s) / 2) : 0,
          transform: `scale(${s})`,
          transformOrigin: "top left",
          visibility: nat > 0 ? "visible" : "hidden",
        }}
      >
        {children}
      </div>
    </div>
  );
}

const KPI_H = 150;

// ── 2 問題 ──────────────────────────────────────────────────

// 用第 8 頁「資料長相」同一則真實留言（ed8cext）開場，答案（第 3 人 neutral）留到第 8 頁才揭曉。
// 1／4 取自評估範圍頁：前兩人一致的 3,153 題裡 24.7% 其實有爭議。

const FONT_TC = "'Noto Sans TC', 'PingFang TC', 'Inter', sans-serif";

function Rater({ who, ans, hidden }: { who: string; ans: string; hidden?: boolean }) {
  return (
    <div
      style={{
        flex: 1,
        borderRadius: 14,
        padding: "18px 24px",
        background: hidden ? DC.goldSoft : DC.white,
        border: hidden ? `2px dashed ${DC.gold}` : `1px solid ${DC.border}`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
      }}
    >
      <div style={{ fontSize: 22, color: hidden ? DC.goldInk : DC.muted }}>{who}</div>
      <div style={{ fontSize: 40, fontWeight: 700, fontFamily: hidden ? FONT_TC : MONO, color: hidden ? DC.goldInk : DC.navy, display: "flex", alignItems: "center", gap: 10 }}>
        {hidden && <Lock size={34} />}
        {ans}
      </div>
    </div>
  );
}

function ProblemPage({ area }: CustomSlideProps) {
  const stat = { display: "flex", alignItems: "baseline", gap: 24, padding: "10px 0" };
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", gap: 22, fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ background: DC.sunken, borderLeft: `6px solid ${DC.navy}`, borderRadius: 10, padding: "16px 28px" }}>
        <div style={{ fontSize: 20, color: DC.muted, marginBottom: 6 }}>一則 Reddit 留言，請三個人標情緒（正面／負面／模糊／中立）</div>
        <div style={{ fontSize: 34, color: DC.ink, fontStyle: "italic", fontFamily: "'Inter', 'Helvetica Neue', Arial, sans-serif" }}>
          “I instinctively thought that meant ‘That's gotta hurt’”
        </div>
      </div>
      <div style={{ display: "flex", gap: 28 }}>
        <Rater who="第 1 人・看得到" ans="positive" />
        <Rater who="第 2 人・看得到" ans="positive" />
        <Rater who="第 3 人・藏起來" ans="？" hidden />
      </div>
      <div style={{ fontSize: 34, fontWeight: 700, color: DC.navy, textAlign: "center" }}>問題：第 3 人會不會給不同的答案？</div>
      <div style={{ borderTop: `2px solid ${DC.border}`, paddingTop: 8 }}>
        <div style={stat}>
          <div style={{ width: 150, fontSize: 48, fontWeight: 700, color: DC.red }}>1／4</div>
          <div style={{ fontSize: 26 }}>前兩人一致的題，有 1／4 第 3 人其實不同</div>
        </div>
        <div style={stat}>
          <div style={{ width: 150, fontSize: 30, fontWeight: 700, color: DC.navy }}>任務</div>
          <div style={{ fontSize: 26 }}>
            用留言和兩份標註做<b>二元分類</b>；在前兩人一致的題目中，複核模型排名前 10%
            <div style={{ fontSize: 20, color: DC.muted, marginTop: 4 }}>不是回歸、不是集群；降維只用在前處理</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── 02 數據收集 ─────────────────────────────────────────────
// 數字取自 Dataset Card：來源與授權見 1.1，標註數分組見 3.3（去重前）。

// ── 03 前處理 ───────────────────────────────────────────────

// 漏斗表：長條寬度與題數成比例（57,703 為 100%）；切分列畫 70／15／15 三段，藏答案列畫 2 露 1 藏。

// ── 03 資料長相：前處理前後 ─────────────────────────────────
// 取自 data/raw/goemotions-atr-*.parquet 與 artifacts/manifests/（reveal_seed0、split）。
// 挑短、無冒犯字眼的留言；annotator_id 只是上游的流水號，不是身分。

type RawRow = { id: string; text?: string; who: string; ans: string; out?: boolean };

const RAW_ROWS: RawRow[] = [
  { id: "ed9hgw0", text: "I think I should try this. Thanks, OP.", who: "16", ans: "positive" },
  { id: "ed9hgw0", who: "2", ans: "positive" },
  { id: "ed9hgw0", who: "52", ans: "positive" },
  { id: "ed8cext", text: "I instinctively thought that meant “That's gotta hurt”", who: "37", ans: "positive" },
  { id: "ed8cext", who: "60", ans: "neutral" },
  { id: "ed8cext", who: "61", ans: "positive" },
  { id: "ed9zkng", text: "The Rockets, too. This month will be a horror show.", who: "39", ans: "neutral" },
  { id: "ed9zkng", who: "40", ans: "neutral" },
  { id: "ed9zkng", who: "51", ans: "negative" },
  { id: "eesvtkt", text: "Looks like pretty much any Donkeys fan.", who: "共 5 人", ans: "（5 列）", out: true },
];

type ItemRow = { id: string; text: string; shown: [string, string]; hidden: string; z: 0 | 1; split: string; note: string; tone: "plain" | "gold" | "muted" };

const ITEM_ROWS: ItemRow[] = [
  { id: "ed9hgw0", text: "I think I should try this. Thanks, OP.", shown: ["positive", "positive"], hidden: "positive", z: 0, split: "train", note: "三人一致", tone: "plain" },
  { id: "ed8cext", text: "I instinctively thought that meant “That's gotta hurt”", shown: ["positive", "positive"], hidden: "neutral", z: 1, split: "test", note: "看似一致，其實有爭議：要猜的就是這種", tone: "gold" },
  { id: "ed9zkng", text: "The Rockets, too. This month will be a horror show.", shown: ["neutral", "negative"], hidden: "neutral", z: 1, split: "train", note: "前兩人已不同，直接送檢查", tone: "muted" },
];

function DataTable({ head, widths, children, title, sub }: { head: string[]; widths: string[]; children: ReactNode; title: string; sub: string }) {
  const font = "'Noto Sans TC', 'PingFang TC', 'Inter', sans-serif";
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 0, fontFamily: font }}>
      <div style={{ fontSize: 26, fontWeight: 700, color: DC.ink }}>{title}</div>
      <div style={{ fontSize: 18, color: DC.muted }}>{sub}</div>
      <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", background: DC.white, border: `1px solid ${DC.border}`, fontSize: 18, color: DC.body }}>
        <colgroup>
          {widths.map((w, i) => (
            <col key={i} style={{ width: w }} />
          ))}
        </colgroup>
        <thead>
          <tr style={{ background: DC.navySoft, color: DC.navy }}>
            {head.map((h) => (
              <th key={h} style={{ textAlign: "left", padding: "8px 10px", fontWeight: 700, borderBottom: `2px solid ${DC.navy}` }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

const MONO = "'JetBrains Mono', 'SFMono-Regular', Menlo, monospace";

// ── 6 方法 ──────────────────────────────────────────────────
// 查表的四列分歧率取自研究規格 8.4（同意標籤先驗）。

// 表格：方法 4、5 各只和方法 3 差一格，那一格用金底標出。

// 模型名稱的英文對照（簡報的方法表與調參表共用）
const MODEL_EN: Record<string, string> = { "TF-IDF＋邏輯迴歸": "Logistic Regression", "TF-IDF＋梯度提升樹": "Gradient Boosting", "BGE-M3＋邏輯迴歸": "Logistic Regression" };

function ModelName({ name }: { name: string }) {
  const en = MODEL_EN[name];
  return (
    <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <span>{name}</span>
      {en && <span style={{ fontSize: "0.72em", fontWeight: 400, color: DC.muted }}>{en}</span>}
    </span>
  );
}

type MethodRow = { n: string; name: string; text: string; clf: string; train: string; base?: boolean; changed?: "text" | "clf"; tag?: string };

const METHOD_ROWS: MethodRow[] = [
  { n: "1", name: "隨便排", text: "—（什麼都不看）", clf: "—", train: "不用", base: true },
  { n: "2", name: "查表", text: "前兩人同意哪個標籤（都說中立：43.8% 會翻盤）", clf: "—", train: "不用", base: true },
  { n: "3", name: "TF-IDF＋邏輯迴歸", text: "TF-IDF（字詞統計）：出現哪些字", clf: "邏輯迴歸", train: "要" },
  { n: "4", name: "TF-IDF＋梯度提升樹", text: "TF-IDF", clf: "梯度提升樹", train: "要", changed: "clf", tag: "換分類器" },
  { n: "5", name: "BGE-M3＋邏輯迴歸", text: "BGE-M3（語意向量）：整句的意思", clf: "邏輯迴歸", train: "要", changed: "text", tag: "換看文字的方式" },
];

function MethodPage({ area }: CustomSlideProps) {
  const cols = "56px 320px 1fr 190px 130px 240px";
  const head = { fontSize: 22, color: DC.navy, fontWeight: 700, padding: "12px 14px" };
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", justifyContent: "center", gap: 20, fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ display: "grid", gridTemplateColumns: cols, border: `1px solid ${DC.border}`, borderRadius: 12, overflow: "hidden" }}>
        {["", "方法", "看文字的方式", "分類器", "要訓練嗎", ""].map((h, i) => (
          <div key={i} style={{ ...head, background: DC.navySoft, borderBottom: `2px solid ${DC.navy}` }}>
            {h}
          </div>
        ))}
        {METHOD_ROWS.map((r) => {
          const base = {
            padding: "13px 14px",
            borderTop: `1px solid ${DC.border}`,
            fontSize: 25,
            color: r.base ? DC.muted : DC.ink,
            display: "flex",
            alignItems: "center",
          };
          const hi = (k: "text" | "clf") =>
            r.changed === k ? { background: DC.goldSoft, color: DC.goldInk, fontWeight: 700, boxShadow: `inset 0 0 0 2px ${DC.gold}` } : {};
          return (
            <Fragment key={r.n}>
              <div style={{ ...base, fontWeight: 700, color: r.base ? DC.muted : DC.navy, justifyContent: "center" }}>{r.n}</div>
              <div style={{ ...base, fontWeight: 700 }}>
                <ModelName name={r.name} />
              </div>
              <div style={{ ...base, ...hi("text") }}>{r.text}</div>
              <div style={{ ...base, ...hi("clf") }}>{r.clf}</div>
              <div style={base}>{r.train}</div>
              <div style={{ ...base, fontSize: 21, color: DC.goldInk, fontWeight: 700, whiteSpace: "nowrap" }}>{r.tag ? `← ${r.tag}` : ""}</div>
            </Fragment>
          );
        })}
      </div>
      <div style={{ fontSize: 22, color: DC.muted }}>方法 3–5 都加上前兩人的答案當特徵，都用 GridSearchCV 調參</div>
    </div>
  );
}

// ── 整體架構、模型流程 ──────────────────────────────────────
// 整體架構在投影片上簡化成五步一排加一條規則；完整的容器圖（pipeline-container-view）留在 docs/40-tech-stack.mdx 第 3 節。
// 模型流程同樣改為表格；原本的 scoring-flow-view 元件留在 docs/40-tech-stack.mdx。

// ── A8 特徵：模型實際看到的數字（第 6 頁三種方法的輸入展開）──────────────
// TF-IDF 權重：2026-12-20 以 models.build_vectorizer（只用 train 文字 fit，詞彙 31,443 個）
// transform 開場那則（ed8cext，屬 test）算出，列出全部 7 個非零欄；矩陣再接 8 個可見特徵＝31,451 欄。
// PCA 保留 54% 見 PCA_CUM；8 個特徵的定義見 src/splitsense/features.py visible_features()。

const TFIDF_EX: [string, number][] = [
  ["meant that", 0.501],
  ["thought that", 0.43],
  ["hurt", 0.384],
  ["meant", 0.383],
  ["gotta", 0.357],
  ["thought", 0.29],
  ["that", 0.241],
];

// 特徵欄直接寫意思；note 補充標籤名稱或算法。
const FEAT_DEF: { k: string; note: ReactNode; v: string }[] = [
  { k: "4 個標籤各被前兩人選了幾次", note: "positive／negative／ambiguous／neutral", v: "2／0／0／0" },
  { k: "前兩人是否不同（0／1）", note: "", v: "0" },
  { k: "兩個答案的分散程度", note: "entropy，0＝完全一致", v: "0" },
  { k: "出現幾種不同標籤", note: "", v: "1" },
  { k: "最多票和第二多票的差距", note: <Tex tex={String.raw`\dfrac{\text{最多票} - \text{次多票}}{2}`} />, v: "1" },
];

function FeaturePage({ area }: CustomSlideProps) {
  const card = { border: `1px solid ${DC.border}`, borderRadius: 14, padding: "12px 20px", background: DC.white, display: "flex", flexDirection: "column" as const, gap: 5 };
  const h = { fontSize: 24, fontWeight: 700, color: DC.navy };
  const sub = { fontSize: 17, color: DC.muted, lineHeight: 1.4 };
  return (
    <div style={{ height: area.h, display: "flex", gap: 28, fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ flex: 1.05, minWidth: 0, display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ fontSize: 22, fontWeight: 700, color: DC.ink }}>① 文字的特徵（二選一）</div>
        <div style={card}>
          <div style={h}>TF-IDF：31,443 欄，這則只有 7 欄不是 0</div>
          <div style={sub}>每個單字或兩字詞一欄；詞彙表只用訓練集建，至少出現在 2 題才收。權重＝出現次數 × 罕見程度</div>
          {TFIDF_EX.map(([w, v]) => (
            <div key={w} style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 150, fontFamily: MONO, fontSize: 19, color: DC.ink }}>{w}</div>
              <div style={{ flex: 1, background: DC.sunken, borderRadius: 5 }}>
                <div style={{ width: `${(v / 0.55) * 100}%`, height: 16, background: DC.navy, borderRadius: 5 }} />
              </div>
              <div style={{ width: 56, textAlign: "right", fontSize: 20, fontWeight: 700, color: DC.navy, fontVariantNumeric: "tabular-nums" }}>{v.toFixed(2)}</div>
            </div>
          ))}
          <div style={sub}>罕見的詞組（meant that）權重高，常見的 that 權重低</div>
          <div style={{ fontSize: 19, fontWeight: 700, color: DC.navy }}>TF-IDF 模型輸入＝31,443 個文字特徵＋8 個標註特徵＝31,451 維</div>
        </div>
        <div style={card}>
          <div style={h}>BGE-M3：整句 → 1,024 個數字 → PCA 64 個</div>
          <div style={sub}>多語語意模型把整句的意思編成向量，每一維沒有字面意義；PCA 壓成 64 維，保留約 54% 的變異量</div>
        </div>
      </div>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ fontSize: 22, fontWeight: 700, color: DC.ink }}>② 前兩人答案的 8 個特徵（三個模型都用）</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 140px", border: `1px solid ${DC.border}`, borderRadius: 12, overflow: "hidden" }}>
          {["特徵", "這則"].map((t, i) => (
            <div key={t} style={{ fontSize: 19, fontWeight: 700, color: DC.navy, padding: "9px 16px", background: DC.navySoft, borderBottom: `2px solid ${DC.navy}`, textAlign: i === 1 ? "right" : "left" }}>
              {t}
            </div>
          ))}
          {FEAT_DEF.map((r, i) => {
            const c = { padding: "11px 16px", borderTop: i ? `1px solid ${DC.border}` : undefined, display: "flex", alignItems: "center" };
            return (
              <Fragment key={r.k}>
                <div style={{ ...c, flexDirection: "column", alignItems: "flex-start", gap: 2 }}>
                  <span style={{ fontSize: 22, fontWeight: 700, color: DC.ink }}>{r.k}</span>
                  {r.note && <span style={{ fontSize: 17, color: DC.muted }}>{r.note}</span>}
                </div>
                <div style={{ ...c, justifyContent: "flex-end", fontSize: 22, fontWeight: 700, color: DC.navy, whiteSpace: "nowrap" }}>{r.v}</div>
              </Fragment>
            );
          })}
        </div>
        <div style={{ background: DC.goldSoft, border: `2px solid ${DC.gold}`, borderRadius: 12, padding: "12px 20px", fontSize: 20, lineHeight: 1.5, color: DC.ink }}>
          前兩人一致的題，後 4 個每題都一樣；真正有用的是<b style={{ color: DC.goldInk }}>同意了哪個標籤</b>——這正是查表用的資訊
        </div>
      </div>
    </div>
  );
}

// ── 04 超參數調整 ───────────────────────────────────────────
// 格線取自 src/splitsense/models.py；最佳參數、CV 分數與耗時取自研究規格 8.4.1。

// 表格：一列一個模型；CV 與測試兩欄並排。

const TUNE_ROWS: { name: string; grid: ReactNode; cost: string; best: ReactNode; cv: string; test: string }[] = [
  {
    name: "TF-IDF＋邏輯迴歸",
    grid: <>C（6 個值）× class_weight（2）</>,
    cost: "12 組・13 秒",
    best: <>C＝0.003、不加權</>,
    cv: "19.4",
    test: "19.3",
  },
  {
    name: "TF-IDF＋梯度提升樹",
    grid: <>learning_rate（2）× max_depth（2）</>,
    cost: "4 組・111 秒",
    best: <>0.05、深度 3</>,
    cv: "20.4",
    test: "19.4",
  },
  {
    name: "BGE-M3＋邏輯迴歸",
    grid: (
      <>
        PCA 維度（3）× 標準化（2）
        <br />× C（6）× class_weight（2）
      </>
    ),
    cost: "72 組・395 秒",
    best: (
      <>
        64 維、不標準化
        <br />
        C＝0.003
      </>
    ),
    cv: "20.1",
    test: "21.8",
  },
];

// ── 04 訓練過程的曲線 ───────────────────────────────────────
// 數字正本：scripts/run_training_curves.py 寫出的 artifacts/models/training_curves/*.csv
// （2026-12-07 執行）。驗證一律用 val split，不碰 test。
// recharts 的折線圖不能設 y 軸範圍，loss 落在 0.43–0.56 會被壓成平線，所以這裡手畫 SVG。

type LSeries = { label: string; color: string; dashed?: boolean; dots?: boolean; pts: [number, number][] };

function LineFig({
  width,
  height,
  title,
  xLabel,
  yLabel,
  x: [xMin, xMax],
  xLog = false,
  xTicks,
  y: [yMin, yMax],
  yTicks,
  yFmt = (v: number) => String(v),
  series,
  markers = [],
}: {
  width: number;
  height: number;
  title: string;
  xLabel: string;
  yLabel: string;
  x: [number, number];
  xLog?: boolean;
  xTicks: { v: number; label: string }[];
  y: [number, number];
  yTicks: number[];
  yFmt?: (v: number) => string;
  series: LSeries[];
  markers?: { x: number; label: string; anchor?: "start" | "end" }[];
}) {
  const L = 92;
  const R = 28;
  const T = 104;
  const B = 84;
  const pw = width - L - R;
  const ph = height - T - B;
  const fx = (v: number) => {
    const t = xLog ? (Math.log10(v) - Math.log10(xMin)) / (Math.log10(xMax) - Math.log10(xMin)) : (v - xMin) / (xMax - xMin);
    return L + t * pw;
  };
  const fy = (v: number) => T + (1 - (v - yMin) / (yMax - yMin)) * ph;
  const font = "'Noto Sans TC', 'PingFang TC', 'Inter', sans-serif";
  return (
    <svg width={width} height={height} role="img" aria-label={title} style={{ fontFamily: font, flex: "none", display: "block" }}>
      <text x={0} y={30} fontSize={26} fontWeight={700} fill={DC.ink}>
        {title}
      </text>
      <g transform="translate(0, 62)">
        {series.map((s, i) => {
          const lx = i * 300;
          return (
            <g key={s.label}>
              <line x1={lx} y1={0} x2={lx + 34} y2={0} stroke={s.color} strokeWidth={4} strokeDasharray={s.dashed ? "8 6" : undefined} />
              <text x={lx + 44} y={6} fontSize={18} fill={DC.body}>
                {s.label}
              </text>
            </g>
          );
        })}
      </g>
      {yTicks.map((v) => (
        <g key={v}>
          <line x1={L} y1={fy(v)} x2={L + pw} y2={fy(v)} stroke={DC.border} />
          <text x={L - 12} y={fy(v) + 6} textAnchor="end" fontSize={17} fill={DC.muted}>
            {yFmt(v)}
          </text>
        </g>
      ))}
      {xTicks.map((t) => (
        <text key={t.label} x={fx(t.v)} y={T + ph + 28} textAnchor="middle" fontSize={17} fill={DC.muted}>
          {t.label}
        </text>
      ))}
      <text x={L + pw / 2} y={height - 8} textAnchor="middle" fontSize={18} fill={DC.body}>
        {xLabel}
      </text>
      <text x={18} y={T + ph / 2} textAnchor="middle" fontSize={18} fill={DC.body} transform={`rotate(-90 18 ${T + ph / 2})`}>
        {yLabel}
      </text>
      {markers.map((m) => (
        <g key={m.label}>
          <line x1={fx(m.x)} y1={T} x2={fx(m.x)} y2={T + ph} stroke={DC.muted} strokeDasharray="5 5" />
          <text x={fx(m.x) + (m.anchor === "end" ? -8 : 8)} y={T + 22} textAnchor={m.anchor ?? "start"} fontSize={17} fontWeight={700} fill={DC.ink}>
            {m.label}
          </text>
        </g>
      ))}
      {series.map((s) => (
        <g key={s.label}>
          <polyline
            points={s.pts.map(([a, b]) => `${fx(a)},${fy(b)}`).join(" ")}
            fill="none"
            stroke={s.color}
            strokeWidth={3.5}
            strokeDasharray={s.dashed ? "8 6" : undefined}
            strokeLinejoin="round"
          />
          {s.dots && s.pts.map(([a, b]) => <circle key={a} cx={fx(a)} cy={fy(b)} r={6} fill={s.color} />)}
        </g>
      ))}
    </svg>
  );
}

// 梯度提升樹（learning_rate 0.05、max_depth 3）關掉 early stopping 跑 300 輪，每 10 輪取一點
const GB_LOSS: [number, number, number][] = [
  [1, 0.5513, 0.5495], [10, 0.5159, 0.5126], [20, 0.4977, 0.4943], [30, 0.4885, 0.4854],
  [40, 0.4834, 0.4811], [50, 0.4799, 0.4784], [60, 0.4771, 0.477], [70, 0.4746, 0.4762],
  [80, 0.4724, 0.4759], [90, 0.4703, 0.4758], [100, 0.4684, 0.4756], [110, 0.4661, 0.4751],
  [120, 0.4643, 0.4749], [130, 0.4625, 0.4746], [140, 0.4607, 0.4743], [150, 0.4591, 0.4744],
  [160, 0.4574, 0.4743], [170, 0.4557, 0.4742], [180, 0.4542, 0.4743], [190, 0.4527, 0.4746],
  [200, 0.4511, 0.4745], [210, 0.4495, 0.4744], [220, 0.4481, 0.4743], [230, 0.4466, 0.4744],
  [240, 0.4451, 0.4743], [250, 0.4436, 0.4742], [260, 0.4422, 0.4744], [270, 0.4408, 0.4744],
  [280, 0.4395, 0.4745], [290, 0.4382, 0.4747], [300, 0.4367, 0.4748],
];

// 學習曲線：訓練題目取 10%–100%（100% ＝ 22,122 題），val split 上 5 個 reveal seed 的平均
const LEARN: { f: number; tfidf: number; bge: number }[] = [
  { f: 10, tfidf: 19.35, bge: 21.43 },
  { f: 25, tfidf: 21.04, bge: 21.69 },
  { f: 50, tfidf: 21.12, bge: 21.09 },
  { f: 75, tfidf: 20.65, bge: 20.91 },
  { f: 100, tfidf: 20.29, bge: 21.17 },
];

// C 的驗證曲線：字詞統計 ＋ 邏輯迴歸，GroupKFold 5 折的 CV 抓到率

// ── 7 結果 ──────────────────────────────────────────────────

const RESULTS = [
  { m: "隨便排", sub: "", r: 9.5 },
  { m: "查表", sub: "", r: 18.5 },
  { m: "TF-IDF", sub: "＋邏輯迴歸", r: 19.3 },
  { m: "TF-IDF", sub: "＋梯度提升樹", r: 19.4 },
  { m: "BGE-M3", sub: "＋邏輯迴歸", r: 21.8 },
];

// 比照作業 6 的長條圖：標題註明測試集，數值標在長條上方。
function ResultsPage({ area }: CustomSlideProps) {
  const max = 25;
  const plotH = area.h - 185;
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ fontSize: 26, fontWeight: 700, color: DC.ink }}>Recall@10%（各次取前兩人一致題目的前 10%，五次平均）</div>
      <div style={{ flex: 1, display: "flex", alignItems: "flex-end", gap: 56, padding: "0 40px", borderBottom: `2px solid ${DC.line}` }}>
        {RESULTS.map((d) => {
          const best = d.r === Math.max(...RESULTS.map((x) => x.r));
          const base = d.m === "隨便排";
          return (
            <div key={d.m + d.sub} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
              <div style={{ fontSize: 40, fontWeight: 700, color: best ? DC.goldInk : base ? DC.muted : DC.navy }}>{d.r.toFixed(1)}%</div>
              <div style={{ width: "100%", height: (d.r / max) * plotH, background: best ? DC.gold : base ? DC.line : DC.navy, borderRadius: "6px 6px 0 0" }} />
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 56, padding: "12px 40px 0" }}>
        {RESULTS.map((d) => (
          <div key={d.m + d.sub} style={{ flex: 1, textAlign: "center", fontSize: 24, fontWeight: 700, color: DC.ink, lineHeight: 1.35 }}>
            {d.m}
            {d.sub && <div>{d.sub}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── 8 重做 5 次 ─────────────────────────────────────────────

// 逐 seed 配對差（百分點），對照「字詞統計 ＋ 邏輯迴歸」
const PAIRED_DIFF = [
  { run: "第 1 次", gb: 0.26, bge: 2.71 },
  { run: "第 2 次", gb: -0.25, bge: 2.53 },
  { run: "第 3 次", gb: -0.13, bge: 1.53 },
  { run: "第 4 次", gb: 0.4, bge: 3.43 },
  { run: "第 5 次", gb: 0.0, bge: 2.03 },
];

function PairedPage({ dark, live, area }: CustomSlideProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: DGAP.md, height: area.h }}>
      <Chart
        dark={dark}
        live={live}
        heading="跟「TF-IDF ＋ 邏輯迴歸」比，每一次多抓到幾個百分點"
        variant="bar"
        data={PAIRED_DIFF}
        categoryKey="run"
        series={[
          { key: "gb", label: "換成梯度提升樹", tone: "muted" },
          { key: "bge", label: "換成 BGE-M3", tone: "blue" },
        ]}
        width={area.w}
        height={area.h - KPI_H - DGAP.md}
        style={{ flex: "none" }}
      />
      <Kpi
        dark={dark}
        items={[
          { label: "換成 BGE-M3", value: "5／5", sub: "次都贏，平均多 2.45 個百分點", tone: "blue", emphasis: true },
          { label: "換成梯度提升樹", value: "2／5", sub: "次贏，平均只多 0.05，跟沒換一樣" },
        ]}
        style={{ flex: "none", height: KPI_H }}
      />
    </div>
  );
}

// ── 05 混淆矩陣 ─────────────────────────────────────────────
// 數字正本：artifacts/error_analysis/{tfidf,bge}/confusion_matrix.csv、研究規格 8.4.4。
// 門檻由 val 在預算 10% 處取得再套到 test，5 個 reveal seed 相加。

// 樣式比照課堂作業的混淆矩陣：imshow(cmap="Blues", alpha=0.3)，格子相連、格內標數字、
// 黑色外框、軸標 Predicted label／True label。顏色依同一張表的最大值縮放。

const BLUES = ["#f7fbff", "#deebf7", "#c6dbef", "#9ecae1", "#6baed6", "#4292c6", "#2171b5", "#08519c", "#08306b"];

function bluesAlpha(t: number, alpha = 0.3): string {
  const x = Math.max(0, Math.min(1, t)) * (BLUES.length - 1);
  const i = Math.min(BLUES.length - 2, Math.floor(x));
  const f = x - i;
  const hex = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  const [a, b] = [hex(BLUES[i]), hex(BLUES[i + 1])];
  const rgb = a.map((v, k) => Math.round((v + (b[k] - v) * f) * alpha + 255 * (1 - alpha)));
  return `rgb(${rgb.join(",")})`;
}

function CmFigure({ title, m, sub }: { title: string; m: [[number, number], [number, number]]; sub: [[string, string], [string, string]] }) {
  const max = Math.max(...m.flat());
  const cell = 180;
  const tick = { fontSize: 22, color: DC.ink };
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
      <div style={{ fontSize: 24, fontWeight: 700, color: DC.ink }}>{title}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ ...tick, writingMode: "vertical-rl", transform: "rotate(180deg)" }}>True label</div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-around", height: cell * 2, ...tick, textAlign: "right" }}>
          <div>0 一致 –</div>
          <div>1 有爭議 –</div>
        </div>
        <div>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(2, ${cell}px)`, border: `2px solid ${DC.ink}` }}>
            {m.flat().map((v, i) => (
              <div key={i} style={{ height: cell, background: bluesAlpha(v / max), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4 }}>
                <div style={{ fontSize: 34, color: DC.ink, fontVariantNumeric: "tabular-nums" }}>{v.toLocaleString("en-US")}</div>
                <div style={{ fontSize: 17, color: DC.muted }}>{sub[Math.floor(i / 2)][i % 2]}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(2, ${cell}px)`, ...tick, textAlign: "center", marginTop: 6 }}>
            <div>0 不送</div>
            <div>1 送檢查</div>
          </div>
          <div style={{ ...tick, textAlign: "center", marginTop: 4 }}>Predicted label</div>
        </div>
      </div>
    </div>
  );
}

const CM_SUB: [[string, string], [string, string]] = [
  ["正確放過", "誤報"],
  ["漏掉", "抓到"],
];

function ConfusionPage({ area }: CustomSlideProps) {
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", justifyContent: "space-between", fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ display: "flex", justifyContent: "space-around" }}>
        <CmFigure title="TF-IDF ＋ 邏輯迴歸" m={[[11050, 845], [3110, 786]]} sub={CM_SUB} />
        <CmFigure title="BGE-M3 ＋ 邏輯迴歸" m={[[11185, 710], [3105, 791]]} sub={CM_SUB} />
      </div>
      <div style={{ display: "flex", gap: 24 }}>
        {[
          { k: "送去檢查的，真的有爭議", v: "48% → 53%", note: <Tex tex={String.raw`\text{precision（精確率）} = \dfrac{\text{抓到}}{\text{抓到} + \text{誤報}}:\ \dfrac{786}{1{,}631} \to \dfrac{791}{1{,}501}`} /> },
          { k: "誤報", v: "845 → 710（少 135 題）", note: "右上角那格：845 − 710 ＝ 135" },
        ].map((x) => (
          <div key={x.k} style={{ flex: 1, background: DC.goldSoft, border: `2px solid ${DC.gold}`, borderRadius: 12, padding: "6px 24px", display: "flex", flexDirection: "column", gap: 0 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
              <span style={{ fontSize: 22, color: DC.body }}>{x.k}</span>
              <span style={{ fontSize: 34, fontWeight: 700, color: DC.goldInk }}>{x.v}</span>
            </div>
            <span style={{ fontSize: 18, color: DC.muted }}>{x.note}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── PCA 累積解釋變異量（調參頁右側小圖）───────────────────────
// 2026-12-14 由 scratchpad 腳本算出：PCA 以和 Pipeline 相同的訓練列（73,596 列 × 1,024 維，
// 5 個 reveal seed 疊加的 hard 訓練列）fit，svd_solver="full"。Pipeline 內 PCA(64) 實際總和 54.0%。

const PCA_CUM: [number, number][] = [
  [1, 5.5], [2, 8.2], [4, 12.1], [8, 18.7], [12, 23.9], [16, 28.0], [24, 34.5], [32, 39.7], [48, 47.8],
  [64, 54.1], [96, 63.6], [128, 70.7], [160, 76.3], [192, 80.8], [256, 87.5], [320, 92.0], [384, 95.0],
  [448, 96.9], [512, 98.0], [640, 99.1], [768, 99.6], [896, 99.9], [1024, 100.0],
];

// ── 誤判的留言（錯誤分析頁右側）──────────────────────────────
// 取自 artifacts/error_analysis/bge/samples_for_reading.csv（reveal seed 0，門檻 0.4448）；
// 前兩人與第三人的答案由 build_items 與 reveal_seed0 對回。挑短、無冒犯字眼的留言。

type MissRow = { text: string; shown: string; hidden: string; p: string };

const MISS_FP: MissRow[] = [
  { text: "Except she doesn't have a wall...", shown: "neutral、neutral", hidden: "neutral", p: "0.47" },
  { text: "Is that not implied by continuing to be friends and work with her?", shown: "neutral、neutral", hidden: "neutral", p: "0.46" },
  { text: "People underrate Beal and overrate JV here.", shown: "neutral、neutral", hidden: "neutral", p: "0.46" },
];

const MISS_FN: MissRow[] = [
  { text: "I couldn't agree more.", shown: "positive、positive", hidden: "negative", p: "0.12" },
  { text: "I cut onions to hide my feelings.", shown: "positive、positive", hidden: "neutral", p: "0.14" },
  { text: "Wow.", shown: "ambiguous、ambiguous", hidden: "positive", p: "0.28" },
];

// ── 05 錯誤分析（合併：群內挑中率 ＋ 誤判的留言）───────────────
// 挑中率取自研究規格 8.6.1；留言取自 MISS_FP／MISS_FN（reveal seed 0）。

function ErrorPage({ area }: CustomSlideProps) {
  const leftW = 560;
  const bars = [
    { k: "隨便挑", v: 46.5, c: DC.line },
    { k: "TF-IDF", v: 48.2, c: DC.navy },
    { k: "BGE-M3", v: 52.7, c: DC.gold },
  ];
  const ex = [
    { tag: "誤報", tone: DC.red, ...MISS_FP[0] },
    { tag: "漏掉", tone: DC.goldInk, ...MISS_FN[0] },
    { tag: "漏掉", tone: DC.goldInk, ...MISS_FN[1] },
  ];
  return (
    <div style={{ height: area.h, display: "flex", gap: 48, fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ width: leftW, flex: "none", display: "flex", flexDirection: "column", justifyContent: "center", gap: 22 }}>
        <div style={{ fontSize: 24, fontWeight: 700, color: DC.ink, lineHeight: 1.4 }}>
          所有模型都押在「前兩人都說中立」這群
          <br />
          <span style={{ fontSize: 21, fontWeight: 400, color: DC.muted }}>群內挑中爭議題的比例（%）</span>
        </div>
        {bars.map((b) => (
          <div key={b.k} style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 110, fontSize: 22, fontWeight: 700, color: DC.ink }}>{b.k}</div>
            <div style={{ flex: 1, background: DC.sunken, borderRadius: 6 }}>
              <div style={{ width: `${(b.v / 60) * 100}%`, height: 40, background: b.c, borderRadius: 6 }} />
            </div>
            <div style={{ width: 80, fontSize: 28, fontWeight: 700, color: b.c === DC.gold ? DC.goldInk : DC.ink, textAlign: "right" }}>{b.v}</div>
          </div>
        ))}
        <div style={{ fontSize: 20, color: DC.muted, lineHeight: 1.6 }}>
          模型學到的線索：否定詞、模糊詞、轉折、比較長的留言
        </div>
      </div>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: 14 }}>
        <div style={{ fontSize: 24, fontWeight: 700, color: DC.ink }}>猜錯的例子</div>
        {ex.map((r) => (
          <div key={r.text} style={{ border: `1px solid ${DC.border}`, borderLeft: `6px solid ${r.tone}`, borderRadius: 10, padding: "12px 18px", background: DC.white }}>
            <div style={{ display: "flex", gap: 12, alignItems: "baseline" }}>
              <span style={{ fontSize: 20, fontWeight: 700, color: r.tone, flex: "none" }}>{r.tag}</span>
              <span style={{ fontSize: 23, fontStyle: "italic", color: DC.ink, fontFamily: "'Inter', 'Helvetica Neue', Arial, sans-serif" }}>“{r.text}”</span>
            </div>
            <div style={{ marginTop: 6, fontSize: 18, color: DC.muted, display: "flex", gap: 16, flexWrap: "wrap" }}>
              <span>前兩人：{r.shown}</span>
              <span>
                第 3 人：<b style={{ color: DC.body }}>{r.hidden}</b>
              </span>
              <span>
                機率 <b style={{ color: DC.ink }}>{r.p}</b>
              </span>
            </div>
          </div>
        ))}
        <div style={{ fontSize: 20, color: DC.muted }}>短句、客套話字面看不出爭議，模型就會漏掉</div>
      </div>
    </div>
  );
}

// ── 06 結論（合併：結果、建議、學到的事、限制與下一步）────────────

// 第一列直接回答開場的問題（第 2 頁「第 3 人會不會給不同的答案？」）。
const FINAL_ROWS: { k: string; v: ReactNode; gold?: boolean }[] = [
  {
    k: "能猜到嗎",
    v: (
      <>
        <b style={{ color: DC.navy }}>可以，但只猜到一部分</b>：只看前兩人與文字，抓到率 <b>9.5% → 21.8%</b>；一張查表就拿到最好方法的 85%
      </>
    ),
  },
  {
    k: "建議",
    v: (
      <>
        先用查表；要上模型就<b style={{ color: DC.goldInk }}>換成 BGE-M3（+2.45，5／5）</b>；把邏輯迴歸換成梯度提升樹，平均只提升 0.05 個百分點（2／5）
      </>
    ),
    gold: true,
  },
  { k: "學到", v: <>資料會偷給答案（標註人數）・分數會失靈（改在難題上比）・對照組要夠強（比查表）</> },
  { k: "課堂技術", v: <>邏輯迴歸輸出機率・Pipeline ＋ GridSearchCV・PCA 降維・混淆矩陣與分類報告</> },
  { k: "還不夠", v: <>固定複核前 10% 時，理論上限約四成；開場案例仍未被抓到。下一步加入標註者歷史、做繁體中文資料</> },
];

function FinalPage({ area }: CustomSlideProps) {
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", justifyContent: "space-between", fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ border: `1px solid ${DC.border}`, borderRadius: 12, overflow: "hidden" }}>
        {FINAL_ROWS.map((r, i) => (
          <div
            key={r.k}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 32,
              padding: "22px 30px",
              borderTop: i ? `1px solid ${DC.border}` : undefined,
              background: r.gold ? DC.goldSoft : DC.white,
            }}
          >
            <div style={{ width: 150, flex: "none", fontSize: 28, fontWeight: 700, color: r.gold ? DC.goldInk : DC.navy, whiteSpace: "nowrap" }}>{r.k}</div>
            <div style={{ fontSize: 25, lineHeight: 1.5, color: DC.ink }}>{r.v}</div>
          </div>
        ))}
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          background: `linear-gradient(90deg, ${DC.navy}, #2a6bbf)`,
          color: DC.white,
          borderRadius: 12,
          padding: "22px 32px",
        }}
      >
        <span style={{ fontSize: 32, fontWeight: 700 }}>謝謝聆聽</span>
        <span style={{ fontSize: 24, opacity: 0.85 }}>Q&amp;A</span>
      </div>
    </div>
  );
}

// ── 14 頁版本的合併頁 ───────────────────────────────────────

// 數據收集＋前處理（原 4、5、6、7）：來源三行 ＋ 漏斗 ＋ 切分與藏答案。

// 調參＋PCA（原 11、12）：最佳設定表 ＋ 小型累積解釋變異量圖。
function TunePcaPage({ area }: CustomSlideProps) {
  const rightW = 520;
  const cols = "300px 1fr 150px 110px";
  const head = { fontSize: 20, color: DC.navy, fontWeight: 700, padding: "10px 14px", background: DC.navySoft, borderBottom: `2px solid ${DC.navy}` };
  const cell = { padding: "18px 14px", borderTop: `1px solid ${DC.border}`, fontSize: 22, lineHeight: 1.4, display: "flex", alignItems: "center" };
  const num = { ...cell, fontSize: 28, fontWeight: 700, color: DC.navy, justifyContent: "flex-end" as const };
  return (
    <div style={{ height: area.h, display: "flex", gap: DGAP.lg, fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: 16 }}>
        <div style={{ fontSize: 22, color: DC.ink, fontWeight: 700 }}>GridSearchCV ＋ 按題目分組的 5 折交叉驗證，只在訓練集內調</div>
        <div style={{ display: "grid", gridTemplateColumns: cols, border: `1px solid ${DC.border}`, borderRadius: 12, overflow: "hidden" }}>
          {["模型", "最佳設定", "交叉驗證 CV", "測試集"].map((h, i) => (
            <div key={h} style={{ ...head, textAlign: i >= 2 ? "right" : "left" }}>
              {h}
            </div>
          ))}
          {TUNE_ROWS.map((r) => (
            <Fragment key={r.name}>
              <div style={{ ...cell, fontWeight: 700, color: DC.ink }}>
                <ModelName name={r.name} />
              </div>
              <div style={cell}>{r.best}</div>
              <div style={num}>{r.cv}</div>
              <div style={num}>{r.test}</div>
            </Fragment>
          ))}
        </div>
        <div style={{ fontSize: 20, color: DC.muted }}>兩欄都是抓到率 R@10%（%）：交叉驗證只用訓練集，測試集是最終成績；
          <br />
          兩者接近＝沒有過擬合
        </div>
      </div>
      <div style={{ width: rightW, flex: "none", display: "flex", flexDirection: "column", justifyContent: "center", gap: 6 }}>
        <LineFig
          width={rightW}
          height={area.h - 110}
          title="PCA 累積解釋變異量（%）"
          xLabel="主成分數（對數刻度）"
          yLabel="%"
          x={[1, 1024]}
          xLog
          xTicks={[1, 8, 64, 512].map((v) => ({ v, label: String(v) }))}
          y={[0, 100]}
          yTicks={[0, 25, 50, 75, 100]}
          series={[{ label: "BGE-M3", color: DC.navy, pts: PCA_CUM }]}
          markers={[{ x: 64, label: "64 維：54%", anchor: "end" }]}
        />
        <div style={{ fontSize: 19, color: DC.muted, lineHeight: 1.5 }}>比較 64／128／256 維，交叉驗證選出 64 維，只保留約 54% 的變異量</div>
      </div>
    </div>
  );
}

// 訓練曲線（原 13、14）：梯度提升樹 loss ＋ 學習曲線；C 的驗證曲線拿掉（最佳 C 見調參頁）。
function CurvesPage({ area }: CustomSlideProps) {
  const half = (area.w - DGAP.lg) / 2;
  const pct = (v: number) => `${v}%`;
  return (
    <div style={{ display: "flex", gap: DGAP.lg, height: area.h }}>
      <LineFig
        width={half}
        height={area.h}
        title="梯度提升樹：100 輪後驗證 loss 不再降"
        xLabel="訓練輪數（每一輪加一棵樹）"
        yLabel="log loss"
        x={[0, 300]}
        xTicks={[0, 100, 200, 300].map((v) => ({ v, label: String(v) }))}
        y={[0.43, 0.56]}
        yTicks={[0.44, 0.48, 0.52, 0.56]}
        yFmt={(v) => v.toFixed(2)}
        series={[
          { label: "訓練", color: DC.gold, dashed: true, pts: GB_LOSS.map(([i, tr]) => [i, tr]) },
          { label: "驗證", color: DC.navy, pts: GB_LOSS.map(([i, , va]) => [i, va]) },
        ]}
        markers={[{ x: 100, label: "第 100 輪：驗證 loss 停在 0.476" }]}
      />
      <LineFig
        width={half}
        height={area.h}
        title="學習曲線：資料多 10 倍，抓到率差不多"
        xLabel="訓練題目用了多少（100% ＝ 22,122 題）"
        yLabel="驗證集抓到率（%）"
        x={[10, 100]}
        xTicks={[10, 25, 50, 75, 100].map((v) => ({ v, label: `${v}%` }))}
        y={[18, 23]}
        yTicks={[18, 19, 20, 21, 22, 23]}
        yFmt={pct}
        series={[
          { label: "TF-IDF", color: DC.line, dots: true, pts: LEARN.map((r) => [r.f, r.tfidf]) },
          { label: "BGE-M3", color: DC.navy, dots: true, pts: LEARN.map((r) => [r.f, r.bge]) },
        ]}
      />
    </div>
  );
}

// 指標＋評估範圍（原 16、17）：上方嵌 @ai-visualize 元件 review-routing-flow（橫向分流圖），下方用第 1 組隨機的實際數字講 R@10%。
// 第 1 組：3,153 題、盛行率 24.55% → 774 題有爭議；K＝315，上限 315／774＝40.7%。5 組平均上限 40.48%（2026-12-20 由 split／reveal 重算）。
function MetricScopePage({ dark, live, area }: CustomSlideProps) {
  const diagH = 330;
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", justifyContent: "center", gap: 18, fontFamily: FONT_TC, color: DC.body }}>
      <Fit w={area.w} h={diagH} live={live} dark={dark} label="review-routing-flow" base={1440} maxScale={1.2}>
        <ReviewRoutingFlow panel={false} />
      </Fit>
      <div style={{ border: `1px solid ${DC.border}`, borderRadius: 12, padding: "20px 28px", display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div style={{ fontSize: 24, fontWeight: 700, color: DC.navy, whiteSpace: "nowrap" }}>抓到率（Recall）R@10%</div>
          <div style={{ fontSize: 26, color: DC.ink }}>
            <Tex tex={String.raw`= \dfrac{\text{前 315 題抓到的爭議題}}{\text{這 3,153 題裡的全部爭議題（774）}}`} />
          </div>
          <div style={{ fontSize: 20, color: DC.muted, whiteSpace: "nowrap" }}>（第 1 組示例）</div>
        </div>
        <div style={{ fontSize: 22, color: DC.muted, display: "flex", alignItems: "center", whiteSpace: "pre" }}>
          隨便挑約 <b style={{ color: DC.ink }}>10%</b>・最好的方法 <b style={{ color: DC.goldInk }}>21.8%</b>・第 1 組理論上限 <Tex tex={String.raw`\dfrac{315}{774}`} />＝<b style={{ color: DC.ink }}>40.7%</b>
        </div>
      </div>
      <div style={{ fontSize: 19, color: DC.muted }}>
        不用準確率：人力只夠看前 10%。本頁用第 1 組實際題數說明公式；跨 5 組彙整的理論上限約為 40.5%。
      </div>
    </div>
  );
}

// 整體架構（@ai-visualize 元件 experiment-architecture，文件在 docs/30-presentation.mdx 第 3 段末）
function ArchPage({ dark, live, area }: CustomSlideProps) {
  return (
    <Fit w={area.w} h={area.h} live={live} dark={dark} label="experiment-architecture" base={1440} maxScale={1.2}>
      <ExperimentArchitecture panel={false} />
    </Fit>
  );
}

// 資料＋前處理＋資料長相（原 3、4 頁合併）：上半部橫向漏斗，下半部只用開場那則留言（ed8cext）
// 對照前處理前後，另附一題 5 人標被排除的例子。

// 切分格：直接標出訓練／驗證／測試各佔多少（src/splitsense/config.py SPLIT_RATIOS）
const SPLIT_N = (
  <span style={{ display: "flex", gap: 10 }}>
    {[
      ["訓練", "70%"],
      ["驗證", "15%"],
      ["測試", "15%"],
    ].map(([k, v]) => (
      <span key={k} style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", lineHeight: 1.15 }}>
        <span style={{ fontSize: 16, fontWeight: 700, color: DC.navy }}>{k}</span>
        <span>{v}</span>
      </span>
    ))}
  </span>
);

const FUNNEL: { n: ReactNode; k: string; why: ReactNode; tone?: "red" | "gold" }[] = [
  { n: "57,703 題", k: "下載", why: "每題 1–5 人標" },
  { n: "31,766 題", k: "只留 3 人標", why: <span style={{ color: DC.red, fontWeight: 700 }}>4–5 人：人數洩漏答案</span>, tone: "red" },
  { n: "31,603 題", k: "去掉重複文字", why: "少 163 筆" },
  { n: SPLIT_N, k: "以題目隨機切分", why: <>按有無歧見分層<br />同一題不跨兩邊</> },
  { n: "露 2 藏 1", k: "藏答案", why: "第 3 份只算答案", tone: "gold" },
];

function DataMergedPage({ area }: CustomSlideProps) {
  const cell = { padding: "6px 10px", borderBottom: `1px solid ${DC.border}`, verticalAlign: "top" as const, lineHeight: 1.35 };
  const mono = { fontFamily: MONO, fontSize: 17 };
  const raw = RAW_ROWS.filter((r) => r.id === "ed8cext" || r.id === "eesvtkt");
  const item = ITEM_ROWS.find((r) => r.id === "ed8cext") as ItemRow;
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", gap: 18, fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ fontSize: 21, color: DC.muted }}>
        來源：<b style={{ color: DC.ink }}>GoEmotions</b>（Google Research，Reddit 留言，Apache-2.0）・TID-8 整理成 4 類情緒，<b style={{ color: DC.ink }}>保留每個人各自的答案</b>
      </div>
      <div style={{ display: "flex", alignItems: "stretch", gap: 8 }}>
        {FUNNEL.map((f, i) => (
          <Fragment key={f.k}>
            {i > 0 && <div style={{ alignSelf: "center", fontSize: 28, fontWeight: 700, color: DC.navy }}>→</div>}
            <div
              style={{
                flex: 1,
                borderRadius: 12,
                padding: "12px 14px",
                border: `2px solid ${f.tone === "gold" ? DC.gold : DC.navy}`,
                background: f.tone === "gold" ? DC.goldSoft : DC.white,
                display: "flex",
                flexDirection: "column",
                gap: 4,
              }}
            >
              <span style={{ fontSize: 18, color: f.tone === "gold" ? DC.goldInk : DC.navy, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}>
                {f.tone === "gold" && <Lock size={15} />}
                {f.k}
              </span>
              <span style={{ fontSize: 28, fontWeight: 700, color: f.tone === "gold" ? DC.goldInk : DC.ink, whiteSpace: "nowrap" }}>{f.n}</span>
              <span style={{ fontSize: 17, color: DC.muted }}>{f.why}</span>
            </div>
          </Fragment>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 56px 1fr", alignItems: "start", flex: 1 }}>
        <DataTable
          title="前處理前：一列 ＝ 一人一份標註"
          sub="193,633 列 × 41 欄"
          head={["uid", "留言", "標註者", "answer"]}
          widths={["17%", "47%", "14%", "22%"]}
        >
          {raw.map((r, i) => {
            const first = Boolean(r.text);
            const st = {
              ...cell,
              borderTop: first && i > 0 ? `2px solid ${DC.line}` : undefined,
              color: r.out ? DC.muted : undefined,
              textDecoration: r.out ? "line-through" : undefined,
              background: r.out ? DC.redSoft : undefined,
            };
            return (
              <tr key={i}>
                <td style={{ ...st, ...mono }}>{first ? r.id : "〃"}</td>
                <td style={st}>{r.text ?? "〃"}</td>
                <td style={{ ...st, ...mono }}>{r.who}</td>
                <td style={{ ...st, ...mono }}>{r.ans}</td>
              </tr>
            );
          })}
        </DataTable>
        <div style={{ textAlign: "center", color: DC.navy, fontSize: 40, fontWeight: 700, alignSelf: "center" }}>→</div>
        <DataTable
          title="前處理後：一列 ＝ 一題"
          sub="31,603 列"
          head={["留言", "露出 2 份", "藏起", "有歧見", "切分"]}
          widths={["36%", "21%", "18%", "12%", "13%"]}
        >
          <tr>
            <td style={{ ...cell, background: DC.goldSoft }}>{item.text}</td>
            <td style={{ ...cell, ...mono, background: DC.goldSoft }}>
              {item.shown[0]}
              <br />
              {item.shown[1]}
            </td>
            <td style={{ ...cell, ...mono, background: DC.goldSoft, color: DC.goldInk, whiteSpace: "nowrap" }}>
              <Lock size={14} style={{ marginRight: 4, verticalAlign: -1 }} />
              {item.hidden}
            </td>
            <td style={{ ...cell, background: DC.goldSoft, fontWeight: 700, fontSize: 24, color: DC.red }}>{item.z}</td>
            <td style={{ ...cell, ...mono, background: DC.goldSoft }}>{item.split}</td>
          </tr>
          <tr>
            <td colSpan={5} style={{ ...cell, background: DC.goldSoft, fontSize: 17, color: DC.goldInk, fontWeight: 700 }}>
              ↳ 看似一致，其實有歧見：要猜的就是這種
            </td>
          </tr>
          <tr>
            <td colSpan={5} style={{ ...cell, borderTop: `2px solid ${DC.line}`, background: DC.redSoft, color: DC.muted, fontSize: 17 }}>
              eesvtkt：5 人標 → 整題排除，不會出現在這張表
            </td>
          </tr>
        </DataTable>
      </div>
    </div>
  );
}

// ── 附錄：Q&A 備用頁（放在「謝謝聆聽」之後，報告時不翻）──────────────
// 對應 docs/30-presentation.mdx 第 7 節最可能被問的四題。

const APX_NOTE = { fontSize: 22, color: DC.muted, lineHeight: 1.5 };

function ApxCallout({ children }: { children: ReactNode }) {
  return (
    <div style={{ background: DC.goldSoft, border: `2px solid ${DC.gold}`, borderRadius: 12, padding: "16px 26px", fontSize: 25, lineHeight: 1.5, color: DC.ink }}>
      {children}
    </div>
  );
}

// A1 標註人數洩漏答案：取自 Dataset Card 3.3（去重前），與元件 annotation-count-leakage 同一組數字。
const COUNT_LEAK = [
  { k: "1 份", r: 0.0, n: 1877 },
  { k: "2 份", r: 30.7, n: 6103 },
  { k: "3 份", r: 49.7, n: 31766, kept: true },
  { k: "4 份", r: 88.1, n: 5533 },
  { k: "5 份", r: 85.5, n: 12424 },
];

function ApxCountPage({ area }: CustomSlideProps) {
  const plotH = area.h - 300;
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", gap: 16, fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ fontSize: 24, fontWeight: 700, color: DC.ink }}>每題的標註人數 vs 有歧見的比例（%）</div>
      <div style={{ flex: 1, display: "flex", alignItems: "flex-end", gap: 56, padding: "0 60px", borderBottom: `2px solid ${DC.line}` }}>
        {COUNT_LEAK.map((d) => (
          <div key={d.k} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <div style={{ fontSize: 34, fontWeight: 700, color: d.kept ? DC.navy : d.r > 80 ? DC.red : DC.muted }}>{d.r.toFixed(1)}%</div>
            <div style={{ width: "100%", height: Math.max(4, (d.r / 100) * plotH), background: d.kept ? DC.navy : DC.line, borderRadius: "6px 6px 0 0" }} />
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 56, padding: "0 60px" }}>
        {COUNT_LEAK.map((d) => (
          <div key={d.k} style={{ flex: 1, textAlign: "center" }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: d.kept ? DC.navy : DC.ink }}>{d.k}</div>
            <div style={{ fontSize: 18, color: DC.muted }}>{d.n.toLocaleString("en-US")} 題{d.kept ? "・只用這組" : ""}</div>
          </div>
        ))}
      </div>
      <ApxCallout>
        <b style={{ color: DC.goldInk }}>人數本身就洩漏答案</b>：4–5 人標的題，是「這題不清楚」才加派人手。混進來或拿人數當特徵，模型不用看文字就能猜對；1–2 人標的題則湊不出第 3 份答案。
      </ApxCallout>
    </div>
  );
}

// A2 全部題目上指標飽和：取自研究規格 8.4 的 full 範圍表（test 4,741 題、K=474）。
const FULL_ROWS = ["隨便排", "entropy 規則", "查表", "TF-IDF＋邏輯迴歸", "TF-IDF＋梯度提升樹", "BGE-M3＋邏輯迴歸"];

function ApxFullPage({ area }: CustomSlideProps) {
  const barW = area.w - 40;
  const certainW = (1588 / 4741) * barW;
  const kW = (474 / 4741) * barW;
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", justifyContent: "center", gap: 14, fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ fontSize: 24, fontWeight: 700, color: DC.ink }}>
        測試集全部 4,741 題，取前 10%（<span style={{ color: DC.red }}>紅框，474 題</span>）
      </div>
      <div style={{ position: "relative", width: barW, height: 84, marginLeft: 20 }}>
        <div style={{ position: "absolute", left: 0, top: 6, width: certainW, height: 72, background: DC.goldSoft, border: `1px solid ${DC.gold}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", paddingLeft: kW }}>
          <div style={{ fontSize: 24, fontWeight: 700, color: DC.goldInk }}>前兩人已不同 1,588 題</div>
          <div style={{ fontSize: 18, color: DC.goldInk }}>100% 有歧見</div>
        </div>
        <div style={{ position: "absolute", left: certainW, top: 6, width: barW - certainW, height: 72, background: DC.navySoft, border: `1px solid ${DC.border}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <div style={{ fontSize: 24, fontWeight: 700, color: DC.navy }}>前兩人一致 3,153 題</div>
          <div style={{ fontSize: 18, color: DC.navy }}>24.7% 有歧見</div>
        </div>
        <div style={{ position: "absolute", left: -4, top: 0, width: kW + 4, height: 84, border: `4px solid ${DC.red}`, borderRadius: 6 }} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 220px 220px", border: `1px solid ${DC.border}`, borderRadius: 12, overflow: "hidden" }}>
        {["方法", "P@10%", "R@10%"].map((h, i) => (
          <div key={h} style={{ fontSize: 20, fontWeight: 700, color: DC.navy, padding: "8px 18px", background: DC.navySoft, borderBottom: `2px solid ${DC.navy}`, textAlign: i ? "right" : "left" }}>
            {h}
          </div>
        ))}
        {FULL_ROWS.map((m, i) => (
          <Fragment key={m}>
            <div style={{ fontSize: 20, padding: "3px 18px", borderTop: i ? `1px solid ${DC.border}` : undefined, color: i ? DC.ink : DC.muted }}>{m}</div>
            <div style={{ fontSize: 20, padding: "3px 18px", borderTop: i ? `1px solid ${DC.border}` : undefined, textAlign: "right", fontVariantNumeric: "tabular-nums", color: i ? DC.ink : DC.muted }}>{i ? "100.0" : "51.0"}</div>
            <div style={{ fontSize: 20, padding: "3px 18px", borderTop: i ? `1px solid ${DC.border}` : undefined, textAlign: "right", fontVariantNumeric: "tabular-nums", color: i ? DC.ink : DC.muted }}>{i ? "20.1" : "10.2"}</div>
          </Fragment>
        ))}
      </div>
      <ApxCallout>
        474 題全落在「前兩人已不同」那一塊，<b style={{ color: DC.goldInk }}>只要把它們排前面就滿分</b>，五種方法分不出高下。所以改在前兩人一致的 3,153 題上比。
      </ApxCallout>
    </div>
  );
}

// A3 對照組為什麼用查表：entropy 在難題組恆為 0；查表四列取自研究規格 7.1（training 分歧率）。
const PRIOR_ROWS = [
  { k: "neutral", r: 43.8 },
  { k: "ambiguous", r: 34.7 },
  { k: "negative", r: 22.0 },
  { k: "positive", r: 12.1 },
];

function ApxPriorPage({ area }: CustomSlideProps) {
  const card = { flex: 1, border: `1px solid ${DC.border}`, borderRadius: 14, padding: "22px 28px", display: "flex", flexDirection: "column" as const, gap: 14, background: DC.white };
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", justifyContent: "center", gap: 24, fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ display: "flex", gap: 32 }}>
        <div style={card}>
          <div style={{ fontSize: 26, fontWeight: 700, color: DC.muted }}>entropy 規則（不適用）</div>
          <div style={{ fontSize: 23, lineHeight: 1.6 }}>
            前兩人答案一樣 → entropy 必為 <b>0</b>
            <br />
            難題組每一題都一樣 → 排序全靠隨機
          </div>
          <div style={{ display: "flex", gap: 32, alignItems: "baseline", marginTop: 8 }}>
            <div>
              <div style={{ fontSize: 18, color: DC.muted }}>entropy</div>
              <div style={{ fontSize: 40, fontWeight: 700, color: DC.muted }}>9.9%</div>
            </div>
            <div style={{ fontSize: 30, color: DC.muted }}>≈</div>
            <div>
              <div style={{ fontSize: 18, color: DC.muted }}>隨便排</div>
              <div style={{ fontSize: 40, fontWeight: 700, color: DC.muted }}>9.5%</div>
            </div>
          </div>
        </div>
        <div style={{ ...card, border: `2px solid ${DC.navy}` }}>
          <div style={{ fontSize: 26, fontWeight: 700, color: DC.navy }}>查表（實際用的對照組）</div>
          <div style={{ fontSize: 20, color: DC.muted }}>前兩人同意的標籤 → 訓練集裡第 3 人翻盤的比例</div>
          {PRIOR_ROWS.map((r) => (
            <div key={r.k} style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 140, fontFamily: MONO, fontSize: 20, color: DC.ink }}>{r.k}</div>
              <div style={{ flex: 1, background: DC.sunken, borderRadius: 6 }}>
                <div style={{ width: `${(r.r / 50) * 100}%`, height: 26, background: DC.navy, borderRadius: 6 }} />
              </div>
              <div style={{ width: 80, textAlign: "right", fontSize: 24, fontWeight: 700, color: DC.navy }}>{r.r.toFixed(1)}%</div>
            </div>
          ))}
          <div style={{ fontSize: 22 }}>
            抓到率 <b style={{ fontSize: 30, color: DC.navy }}>18.5%</b>，不用訓練、不看文字
          </div>
        </div>
      </div>
      <ApxCallout>
        entropy 在難題組恆為 0 是數學事實，不是看了結果才換。改比查表讓對照<b style={{ color: DC.goldInk }}>更嚴格</b>：模型對 entropy 看起來贏一倍，對查表其實只多 0.8（TF-IDF）與 3.2（BGE-M3）。
      </ApxCallout>
    </div>
  );
}

// A4 課程技術對照：取自 docs/30-presentation.mdx 7.1「課內直接用上」。
const COURSE_ROWS: [string, string, string][] = [
  ["NumPy、Pandas", "資料整理、露 2 藏 1", "第 3 週"],
  ["邏輯迴歸（sigmoid、交叉熵）", "方法 3、5", "第 5 週"],
  ["L1／L2 正則化（調 C）", "邏輯迴歸調參", "第 6 週"],
  ["Pipeline", "TF-IDF／PCA → 分類器", "第 6 週"],
  ["先切分再處理（防資料洩漏）", "只在訓練集 fit；洩漏測試", "第 5–7 週"],
  ["k 折交叉驗證、GridSearchCV", "按題目分組 5 折調參", "第 7 週"],
  ["class_weight='balanced'", "調參格線", "第 7 週"],
  ["自訂評分（make_scorer）", "以 Recall@10% 調參", "第 7 週"],
  ["混淆矩陣、precision／recall", "第 11 頁", "第 7 週"],
  ["TF-IDF", "方法 3、4", "第 12 週"],
  ["Gradient Boosting", "方法 4", "第 12 週"],
  ["PCA", "BGE-M3 壓成 64 維", "第 13 週"],
];

function ApxCoursePage({ area }: CustomSlideProps) {
  const cell = { fontSize: 19, padding: "3px 18px", borderTop: `1px solid ${DC.border}` };
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", justifyContent: "center", gap: 10, fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1.2fr 160px", border: `1px solid ${DC.border}`, borderRadius: 12, overflow: "hidden" }}>
        {["課堂技術", "專題裡用在哪", "課程週次"].map((h) => (
          <div key={h} style={{ fontSize: 20, fontWeight: 700, color: DC.navy, padding: "9px 18px", background: DC.navySoft, borderBottom: `2px solid ${DC.navy}` }}>
            {h}
          </div>
        ))}
        {COURSE_ROWS.map(([t, w, wk]) => (
          <Fragment key={t}>
            <div style={{ ...cell, fontWeight: 700, color: DC.ink }}>{t}</div>
            <div style={cell}>{w}</div>
            <div style={{ ...cell, color: DC.muted }}>{wk}</div>
          </Fragment>
        ))}
      </div>
      <div style={APX_NOTE}>課外、由問題設定逼出來的：按題目分組的 GroupKFold、Recall@K%、露 2 藏 1 的設定、多 seed 與配對比較</div>
    </div>
  );
}

// ── A6 模型真的贏查表嗎（斜線圖）─────────────────────────────
// 數字正本：artifacts/models/per_seed_r10_hard.csv（逐 seed R@10%）與 paired_hard_vs_agreed_label_prior.csv（配對差）。
// 查表只有 4 種分數、同分很多，逐 seed 檔是一次同分打散的結果（平均 18.6），主結果 18.5 是多次打散的平均；本頁只講配對差。
const SLOPE_COLS = ["查表", "TF-IDF＋邏輯迴歸", "BGE-M3＋邏輯迴歸"];
const SLOPE_RUNS: [number, number, number][] = [
  [17.83, 18.73, 21.45],
  [18.96, 19.47, 22.0],
  [19.41, 20.56, 22.09],
  [17.79, 18.84, 22.27],
  [18.88, 19.14, 21.17],
];

function ApxSlopePage({ area }: CustomSlideProps) {
  const W = 840;
  const H = area.h;
  const padL = 80, padR = 130, padT = 16, padB = 64;
  const lo = 17, hi = 23;
  const x = (i: number) => padL + (i * (W - padL - padR)) / 2;
  const y = (v: number) => padT + ((hi - v) / (hi - lo)) * (H - padT - padB);
  const card = { borderRadius: 14, padding: "18px 24px", display: "flex", flexDirection: "column" as const, gap: 4 };
  return (
    <div style={{ height: area.h, display: "flex", gap: 32, fontFamily: FONT_TC, color: DC.body }}>
      <svg width={W} height={H} style={{ flex: "none", fontFamily: FONT_TC }}>
        {[17, 18, 19, 20, 21, 22, 23].map((t) => (
          <g key={t}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke={DC.border} strokeWidth={1} />
            <text x={padL - 14} y={y(t) + 6} textAnchor="end" fontSize={17} fill={DC.muted}>{t}%</text>
          </g>
        ))}
        {SLOPE_COLS.map((c, i) => (
          <g key={c}>
            <line x1={x(i)} x2={x(i)} y1={padT} y2={H - padB} stroke={DC.line} strokeWidth={1.5} />
            <text x={x(i)} y={H - padB + 36} textAnchor="middle" fontSize={20} fontWeight={700} fill={DC.ink}>{c}</text>
          </g>
        ))}
        {SLOPE_RUNS.map((r, k) => (
          <g key={k}>
            <line x1={x(0)} y1={y(r[0])} x2={x(1)} y2={y(r[1])} stroke={DC.navy} strokeOpacity={0.45} strokeWidth={3} />
            <line x1={x(1)} y1={y(r[1])} x2={x(2)} y2={y(r[2])} stroke={DC.gold} strokeWidth={3} />
            <circle cx={x(0)} cy={y(r[0])} r={7} fill={DC.muted} />
            <circle cx={x(1)} cy={y(r[1])} r={7} fill={DC.navy} />
            <circle cx={x(2)} cy={y(r[2])} r={7} fill={DC.gold} />
          </g>
        ))}
      </svg>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 20 }}>
        <div style={{ fontSize: 20, color: DC.muted, lineHeight: 1.5 }}>每條線＝一次重做；同一次重做的三個方法，用的是同一批題目、同一組前兩人</div>
        <div style={{ ...card, border: `2px solid ${DC.navy}`, background: DC.navySoft }}>
          <div style={{ fontSize: 20, fontWeight: 700, color: DC.navy }}>TF-IDF＋邏輯迴歸 比查表</div>
          <div style={{ fontSize: 44, fontWeight: 700, color: DC.navy }}>+0.77</div>
          <div style={{ fontSize: 20 }}>5／5 次都贏，但差距小</div>
        </div>
        <div style={{ ...card, border: `2px solid ${DC.gold}`, background: DC.goldSoft }}>
          <div style={{ fontSize: 20, fontWeight: 700, color: DC.goldInk }}>BGE-M3＋邏輯迴歸 比查表</div>
          <div style={{ fontSize: 44, fontWeight: 700, color: DC.goldInk }}>+3.22</div>
          <div style={{ fontSize: 20 }}>5／5 次都贏</div>
        </div>
        <div style={{ fontSize: 18, color: DC.muted }}>單位：百分點（Recall@10%）</div>
      </div>
    </div>
  );
}

// ── A7 查表怎麼排序（一列 3,153 題）──────────────────────────
// 數字正本：reveal seed 0 的 hard test（3,153 題、K=315、774 題有爭議），按「前兩人同意的標籤」分組，
// 由 build_items → build_split_manifest → build_reveal_manifest(seed=0) 算出；五組相加的分歧率見研究規格 8.6.1
// （46.5／29.3／20.8／12.3）。分數是 A3 的 PRIOR_ROWS（training 分歧率）。
const RANK_GROUPS = [
  { k: "都說中立", score: 0.438, n: 885, z: 408 },
  { k: "都說模糊", score: 0.347, n: 198, z: 55 },
  { k: "都說負面", score: 0.22, n: 590, z: 120 },
  { k: "都說正面", score: 0.121, n: 1480, z: 191 },
];
const RANK_N = 3153;
const RANK_K = 315;
const RANK_POS = 774;

function ApxRankPage({ area }: CustomSlideProps) {
  const barW = area.w - 40;
  const px = (n: number) => (n / RANK_N) * barW;
  const fills = [DC.navy, "#5b82bd", "#9fb5d6", "#cfdbec"];
  const hits = (RANK_K * RANK_GROUPS[0].z) / RANK_GROUPS[0].n;
  const steps: { n: string; k: string; v: ReactNode }[] = [
    { n: "1", k: "查表打分", v: <>每題只看前兩人同意的標籤，分數<b>只有 4 種</b></> },
    {
      n: "2",
      k: "依分數排序",
      v: (
        <>
          「都說中立」{RANK_GROUPS[0].n} 題同分、全排最前；名額 {RANK_K} 題<b>連這一組都塞不滿</b>
        </>
      ),
    },
    {
      n: "3",
      k: "組內隨機抽",
      v: (
        <>
          抽 {RANK_K} 題，期望抓到 {RANK_K} × {((RANK_GROUPS[0].z / RANK_GROUPS[0].n) * 100).toFixed(1)}% ≈ <b>{Math.round(hits)} 題</b>
          <br />
          {Math.round(hits)} ÷ {RANK_POS} ≈ <b>{((hits / RANK_POS) * 100).toFixed(1)}%</b>（5 組平均 18.5%）
        </>
      ),
    },
  ];
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", justifyContent: "center", gap: 18, fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ fontSize: 24, fontWeight: 700, color: DC.ink }}>
        第 1 組難題 {RANK_N.toLocaleString("en-US")} 題，依查表分數排成一列（左邊先送複核）
      </div>
      <div style={{ position: "relative", width: barW, marginLeft: 20, paddingTop: 34 }}>
        <div style={{ position: "absolute", left: 0, top: 0, fontSize: 19, fontWeight: 700, color: DC.red }}>
          前 10%＝{RANK_K} 題 ↓
        </div>
        <div style={{ display: "flex", height: 84 }}>
          {RANK_GROUPS.map((g, i) => (
            <div key={g.k} style={{ width: px(g.n), background: fills[i], borderRight: `2px solid ${DC.white}`, display: "flex", alignItems: "center", justifyContent: i === 0 ? "flex-end" : "center", paddingRight: i === 0 ? 24 : 0, color: i < 2 ? DC.white : DC.ink, fontSize: 22, fontWeight: 700, whiteSpace: "nowrap" }}>
              {g.n.toLocaleString("en-US")} 題
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", left: -4, top: 26, width: px(RANK_K) + 4, height: 100, border: `4px solid ${DC.red}`, borderRadius: 6 }} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 20, marginLeft: 20 }}>
        {RANK_GROUPS.map((g, i) => (
          <div key={g.k} style={{ display: "flex", gap: 10, alignItems: "flex-start", lineHeight: 1.4 }}>
            <div style={{ width: 20, height: 20, marginTop: 4, flex: "none", borderRadius: 4, background: fills[i], border: `1px solid ${DC.border}` }} />
            <div>
              <div style={{ fontSize: 21, fontWeight: 700, color: DC.ink }}>{g.k}</div>
              <div style={{ fontSize: 19, color: DC.muted }}>
                分數 {g.score.toFixed(3)}・實際爭議 {((g.z / g.n) * 100).toFixed(1)}%
              </div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 20, marginTop: 6 }}>
        {steps.map((s) => (
          <div key={s.n} style={{ flex: 1, borderTop: `4px solid ${DC.navy}`, paddingTop: 10 }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: DC.navy }}>
              {s.n}　{s.k}
            </div>
            <div style={{ fontSize: 20, lineHeight: 1.55, marginTop: 4 }}>{s.v}</div>
          </div>
        ))}
      </div>
      <ApxCallout>
        模型的名額也全落在「都說中立」這組（第 12 頁）。所以模型要贏查表，只能<b style={{ color: DC.goldInk }}>在組內挑得比隨機準</b>：隨機 46.5%、TF-IDF 48.2%、BGE-M3 52.7%。
      </ApxCallout>
    </div>
  );
}

// ── 04 訓練流程：三種方法怎麼處理同一則留言 ───────────────────────
// TF-IDF 權重取自 TFIDF_EX（附錄 A8）；抓到率與配對差取自 RESULTS／PAIRED_DIFF（研究規格 8.4）。
// 機率 0.146 與第 1,824 名是 2026-12-14 用 best_params.json 的 BGE-M3＋LR 參數重訓（不重新調參）、
// reveal seed 0、hard 範圍 3,153 題算出，所以標在 BGE-M3 那一列；另外兩個方法這則的分數沒有記錄。
// BGE-M3 的 64 格是示意色塊，不是真實向量值。
const BGE_CELLS = Array.from({ length: 64 }, (_, i) => (Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1);

function MiniTree() {
  return (
    <svg width={46} height={40} viewBox="0 0 62 56" aria-hidden="true">
      <path d="M31 8 L14 28 M31 8 L48 28 M14 28 L6 48 M14 28 L22 48 M48 28 L40 48 M48 28 L56 48" stroke={DC.line} strokeWidth={2} fill="none" />
      {[[31, 8], [14, 28], [48, 28]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={5} fill={DC.navy} />)}
      {[6, 22, 40, 56].map((x) => <circle key={x} cx={x} cy={48} r={4.5} fill={DC.gold} />)}
    </svg>
  );
}

function PipelinePage({ area }: CustomSlideProps) {
  const box = (gold: boolean) => ({
    border: gold ? `2.5px solid ${DC.gold}` : `1px solid ${DC.border}`,
    background: gold ? DC.goldSoft : DC.white,
    borderRadius: 12,
    padding: "8px 16px",
    display: "flex",
    flexDirection: "column" as const,
    justifyContent: "center",
    gap: 4,
  });
  const head = (gold: boolean) => ({ fontSize: 20, fontWeight: 700, color: gold ? DC.goldInk : DC.navy });
  const note = { fontSize: 16, color: DC.muted, lineHeight: 1.35, whiteSpace: "nowrap" as const, overflow: "hidden", textOverflow: "ellipsis" };
  const tfidf = (
    <div style={box(false)}>
      <div style={head(false)}>TF-IDF：看出現哪些字</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {TFIDF_EX.slice(0, 4).map(([w, v]) => (
          <span key={w} style={{ fontSize: 15, fontFamily: MONO, padding: "1px 8px", borderRadius: 6, background: DC.navySoft, color: DC.navy, opacity: 0.45 + v }}>
            {w} {v.toFixed(2)}
          </span>
        ))}
      </div>
      <div style={note}>31,443 欄只有 7 欄非 0；接上 8 個特徵共 31,451 欄</div>
    </div>
  );
  const bge = (
    <div style={box(true)}>
      <div style={head(true)}>BGE-M3：讀整句的意思</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(32, 1fr)", gap: 2 }}>
        {BGE_CELLS.map((v, i) => (
          <div key={i} style={{ height: 14, borderRadius: 2, background: v > 0 ? DC.navy : DC.gold, opacity: 0.25 + Math.abs(v) * 0.75 }} />
        ))}
      </div>
      <div style={note}>1,024 個數字 → PCA 壓成 64 個（色塊為示意）</div>
    </div>
  );
  const lr = (
    <div style={box(false)}>
      <div style={head(false)}>邏輯迴歸</div>
      <div style={{ fontSize: 19, lineHeight: 1.45 }}>每欄 × 權重 → 加總 → 壓成 0～1</div>
      <div style={note}>一條直線式的加總，權重可以直接讀</div>
    </div>
  );
  const gb = (
    <div style={box(true)}>
      <div style={head(true)}>梯度提升樹</div>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ fontSize: 17, lineHeight: 1.4 }}>先壓成 200 欄</div>
        <MiniTree />
        <MiniTree />
        <MiniTree />
        <span style={{ fontSize: 20, color: DC.muted }}>…</span>
      </div>
      <div style={note}>一棵棵深度 3 的小樹，每棵修正前面的錯</div>
    </div>
  );
  const rows = [
    { n: "TF-IDF＋邏輯迴歸", s1: tfidf, s2: lr, r: "19.3", d: <>基準</>, gold: false },
    { n: "TF-IDF＋梯度提升樹", s1: tfidf, s2: gb, r: "19.4", d: <>比第 1 列 <b>+0.05</b>，5 次贏 2 次</>, gold: false },
    { n: "BGE-M3＋邏輯迴歸", s1: bge, s2: lr, r: "21.8", d: <>比第 1 列 <b style={{ color: DC.goldInk }}>+2.45</b>，5 次都贏<br />開場那則：0.146，第 1,824 名</>, gold: true },
  ];
  const cols = "250px minmax(0, 1.25fr) 30px minmax(0, 1fr) 30px 250px";
  const arrow = <div style={{ display: "grid", placeItems: "center", fontSize: 24, color: DC.line }}>→</div>;
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", justifyContent: "center", gap: 8, fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 18, flexWrap: "wrap", fontSize: 20 }}>
        <span style={{ fontWeight: 700, color: DC.ink }}>輸入</span>
        <span style={{ fontStyle: "italic", fontSize: 21, color: DC.ink, fontFamily: "'Inter', 'Helvetica Neue', Arial, sans-serif" }}>“I instinctively thought that meant ‘That's gotta hurt’”</span>
        <span style={{ color: DC.muted }}>＋ 前兩人答案的 8 個特徵（三種都接）</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: cols, gap: 0, fontSize: 18, color: DC.muted, fontWeight: 700 }}>
        <div />
        <div>步驟 1・文字變數字</div>
        <div />
        <div>步驟 2・分類器算機率</div>
        <div />
        <div style={{ paddingLeft: 16 }}>抓到率（Recall@10%）</div>
      </div>
      {rows.map((r) => (
        <div key={r.n} style={{ display: "grid", gridTemplateColumns: cols, alignItems: "stretch", marginBottom: 4 }}>
          <div style={{ display: "flex", alignItems: "center", fontSize: 22, fontWeight: 700, color: DC.ink, paddingRight: 12 }}>{r.n}</div>
          {r.s1}
          {arrow}
          {r.s2}
          {arrow}
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", paddingLeft: 16 }}>
            <div style={{ fontSize: 34, fontWeight: 700, lineHeight: 1.1, color: r.gold ? DC.goldInk : DC.navy }}>{r.r}%</div>
            <div style={{ fontSize: 17, color: DC.body, lineHeight: 1.4 }}>{r.d}</div>
          </div>
        </div>
      ))}
      <ApxCallout>
        金框＝和第 1 列相比換掉的一步：換分類器幾乎沒差，<b style={{ color: DC.goldInk }}>換看文字的方式</b>才拉開差距。
      </ApxCallout>
    </div>
  );
}

const deck: Deck = {
  slug: "30-presentation",
  title: "部分標註下的標註分歧預測與複核排序",
  eyebrow: "機器學習實作 · 期末專題",
  generatedAt: "2026-12-07",
  source: "docs/30-presentation.mdx",
  slides: [
    {
      layout: "cover",
      nav: "封面",
      eyebrow: "機器學習實作 · 期末專題",
      title: "部分標註下的\u200B標\u2060註\u2060分\u2060歧預測與複核排序",
      subtitle: "只看前兩個標註，預測這題會不會有爭議",
      meta: ["任務：二元分類，用機率排序", "資料：GoEmotions（Reddit 留言情緒）", "2026 年 12 月"],
      agenda: [
        { n: "01", title: "問題描述", sub: "二元分類，用機率排序" },
        { n: "02", title: "數據收集", sub: "GoEmotions 逐人標註" },
        { n: "03", title: "資料分析與前處理", sub: "人數會洩漏答案" },
        { n: "04", title: "模型訓練", sub: "五種方法、超參數調整" },
        { n: "05", title: "模型評估", sub: "抓到率、重做 5 次" },
        { n: "06", title: "結論", sub: "升級看文字的方式" },
      ],
    },
    {
      layout: "custom",
      nav: "問題",
      num: "01",
      eyebrow: "問題描述",
      title: "只看前兩人，猜第三人會不會給不同答案",
      render: ProblemPage,
    },
    {
      layout: "custom",
      nav: "資料與前處理",
      num: "02",
      eyebrow: "數據收集・資料分析與前處理",
      title: "資料：只留 3 人標的題，露 2 份、藏 1 份",
      render: DataMergedPage,
    },
    {
      layout: "custom",
      nav: "整體架構",
      num: "03",
      eyebrow: "資料分析與前處理",
      title: "整體架構：從兩份標註到複核排序",
      render: ArchPage,
    },
    {
      layout: "custom",
      nav: "五種方法",
      num: "04",
      eyebrow: "模型訓練",
      title: "模型比較：五種方法，從不用訓練的查表到語意模型",
      render: MethodPage,
    },
    {
      layout: "custom",
      nav: "訓練流程",
      num: "04",
      eyebrow: "模型訓練",
      title: "訓練流程：三種方法怎麼處理同一則留言？每次只換一步",
      render: PipelinePage,
    },
    {
      layout: "custom",
      nav: "調參與 PCA",
      num: "04",
      eyebrow: "模型訓練",
      title: "超參數調整：交叉驗證選參數，PCA 選 64 維",
      render: TunePcaPage,
    },
    {
      layout: "custom",
      nav: "訓練曲線",
      num: "04",
      eyebrow: "模型訓練",
      title: "訓練曲線：多訓練、多資料，都沒有更好",
      render: CurvesPage,
    },
    {
      layout: "custom",
      nav: "評估方式",
      num: "05",
      eyebrow: "模型評估",
      title: "評估：只在難題上，看前 10% 抓到幾成",
      render: MetricScopePage,
    },
    {
      layout: "custom",
      nav: "結果",
      num: "05",
      eyebrow: "模型評估",
      title: "BGE-M3 最好，但查表已經拿到大部分",
      titleNote: "模型成績為 5 次平均；對應的理論上限約 40.5%",
      callout: {
        icon: "lightbulb",
        text: "一張查表就從 9.5% 翻倍到 18.5%。重做 5 次：換成 BGE-M3 每次都贏（5／5，平均 +2.45）；換成梯度提升樹只贏 2 次，平均 +0.05，跟沒換一樣。",
      },
      render: ResultsPage,
    },
    {
      layout: "custom",
      nav: "混淆矩陣",
      num: "05",
      eyebrow: "模型評估",
      title: "混淆矩陣：抓到的一樣多，BGE-M3 誤報較少",
      titleNote: "套用驗證集決定的門檻（不是固定前 10%），5 次相加",
      render: ConfusionPage,
    },
    {
      layout: "custom",
      nav: "錯誤分析",
      num: "05",
      eyebrow: "模型評估",
      title: "錯誤分析：BGE-M3 在同一群裡挑得比較準",
      render: ErrorPage,
    },
    {
      layout: "custom",
      nav: "結論",
      num: "06",
      eyebrow: "結論",
      title: "在這個任務上，升級「看文字的方式」比升級模型有用",
      render: FinalPage,
    },
    {
      layout: "custom",
      nav: "附錄：人數洩漏",
      num: "A1",
      eyebrow: "附錄・Q&A 備用",
      title: "為什麼只留 3 人標的題？",
      render: ApxCountPage,
    },
    {
      layout: "custom",
      nav: "附錄：全部題目",
      num: "A2",
      eyebrow: "附錄・Q&A 備用",
      title: "為什麼不在全部題目上比？前 10% 人人滿分",
      render: ApxFullPage,
    },
    {
      layout: "custom",
      nav: "附錄：對照組",
      num: "A3",
      eyebrow: "附錄・Q&A 備用",
      title: "為什麼對照組用查表，不用 entropy？",
      render: ApxPriorPage,
    },
    {
      layout: "custom",
      nav: "附錄：課程對照",
      num: "A4",
      eyebrow: "附錄・Q&A 備用",
      title: "用到哪些課堂技術",
      render: ApxCoursePage,
    },
    {
      layout: "custom",
      nav: "附錄：重做 5 次",
      num: "A5",
      eyebrow: "附錄・Q&A 備用",
      title: "差距會不會是運氣？重做 5 次：BGE-M3 每次都贏",
      titleNote: "每次隨機換一組「前兩人」",
      render: PairedPage,
    },
    {
      layout: "custom",
      nav: "附錄：贏查表嗎",
      num: "A6",
      eyebrow: "附錄・Q&A 備用",
      title: "模型真的贏查表嗎？5 次都贏，但 TF-IDF 只多 0.77",
      titleNote: "每次隨機換一組「前兩人」",
      render: ApxSlopePage,
    },
    {
      layout: "custom",
      nav: "附錄：查表排序",
      num: "A7",
      eyebrow: "附錄・Q&A 備用",
      title: "查表怎麼排序？名額全給「都說中立」，組內只能隨機",
      render: ApxRankPage,
    },
    {
      layout: "custom",
      nav: "附錄：特徵",
      num: "A8",
      eyebrow: "附錄・Q&A 備用",
      title: "特徵：模型實際看到哪些數字",
      titleNote: "以開場那則留言為例",
      render: FeaturePage,
    },
  ],
};

export default deck;
