// 期末簡報 deck（content-present v0.3）。來源：docs/30-presentation.mdx。
// 對象是老師與同學：一頁一個重點、白話用詞、術語第一次出現時附中文說明。
// 數字一律取自研究規格第 8 章；逐 seed 配對差取自 artifacts/models/per_seed_r10_hard.csv。
// 講稿在 slides/30-presentation.講稿.md，匯出時會寫進 PPTX 的備忘稿。
// 匯出 PDF／PPTX：uv run --no-project --with playwright --with python-pptx python scripts/export_deck.py

import { Fragment } from "react";
import type { ReactNode } from "react";
import type { CustomSlideProps, Deck } from "@/lib/decks";
import { DGAP } from "@/components/deck/scale";
import { Chart, Kpi, Rows } from "@/components/deck/blocks";
import { Lock } from "lucide-react";
import { C as DC } from "@notes/components/lib/node-diagram";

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
          <div style={{ width: 150, fontSize: 30, fontWeight: 700, color: DC.goldInk }}>目的</div>
          <div style={{ fontSize: 26 }}>人力有限，先檢查最可能有爭議的題</div>
        </div>
      </div>
    </div>
  );
}

// ── 01 任務類型 ─────────────────────────────────────────────
// 回答課程規範「屬於哪類任務？分類／回歸／降維／集群」。

const TASK_ROWS: { k: string; mark: "✓" | "✗" | "△"; v: string; main?: boolean }[] = [
  { k: "分類", mark: "✓", v: "二元：第 3 人會不會不同（1＝有爭議，0＝沒有）", main: true },
  { k: "回歸", mark: "✗", v: "沒有連續數值要預測" },
  { k: "降維", mark: "△", v: "只用在前處理：PCA 把語意向量 1,024 → 64 維" },
  { k: "集群", mark: "✗", v: "有標準答案，不用分群" },
];

function TaskTypePage({ area }: CustomSlideProps) {
  const markColor = { "✓": DC.navy, "✗": DC.line, "△": DC.goldInk } as const;
  const step = { fontSize: 28, fontWeight: 700, color: DC.ink };
  const arrow = { fontSize: 32, color: DC.navy, fontWeight: 700 };
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", gap: 28, fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ fontSize: 26, color: DC.muted }}>這個專題屬於哪一類任務？</div>
      <div style={{ border: `1px solid ${DC.border}`, borderRadius: 12, overflow: "hidden" }}>
        {TASK_ROWS.map((r, i) => (
          <div
            key={r.k}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 32,
              padding: "18px 32px",
              background: r.main ? DC.navySoft : DC.white,
              borderTop: i ? `1px solid ${DC.border}` : undefined,
              borderLeft: r.main ? `6px solid ${DC.navy}` : "6px solid transparent",
            }}
          >
            <div style={{ width: 90, fontSize: 34, fontWeight: 700, color: r.main ? DC.navy : DC.ink }}>{r.k}</div>
            <div style={{ width: 50, fontSize: 38, fontWeight: 700, color: markColor[r.mark], textAlign: "center" }}>{r.mark}</div>
            <div style={{ fontSize: 28, color: r.main ? DC.ink : DC.muted, fontWeight: r.main ? 700 : 400 }}>{r.v}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 28, paddingTop: 16, borderTop: `2px solid ${DC.border}` }}>
        <span style={step}>不只輸出 0／1，輸出機率</span>
        <span style={arrow}>→</span>
        <span style={step}>機率高的排前面</span>
        <span style={arrow}>→</span>
        <span style={{ ...step, color: DC.goldInk }}>人力只看前 10%</span>
      </div>
    </div>
  );
}

// ── 05 評估指標 ─────────────────────────────────────────────

// 示意例：100 題依模型分數排成 10 × 10（第一排＝排名 1–10），25 題有爭議，前 10 題抓到 5 題。

const METRIC_RED = new Set([
  0, 2, 3, 6, 8, // 第一排（前 10 名）5 題
  11, 14, 17, 22, 25, 29, 31, 36, 43, 48, 52, 57, 64, 69, 71, 75, 83, 88, 92, 97, // 其餘 20 題
]);

function MetricPage({ area }: CustomSlideProps) {
  const sq = 34;
  const gap = 7;
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", justifyContent: "space-between", fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ display: "flex", gap: 72, alignItems: "center" }}>
        <div style={{ flex: "none", padding: "24px 0 0 12px" }}>
          <div style={{ position: "relative", display: "grid", gridTemplateColumns: `repeat(10, ${sq}px)`, gap }}>
            {Array.from({ length: 100 }, (_, i) => (
              <div key={i} style={{ width: sq, height: sq, borderRadius: 6, background: METRIC_RED.has(i) ? DC.red : DC.border }} />
            ))}
            <div style={{ position: "absolute", left: -8, top: -8, width: 10 * sq + 9 * gap + 16, height: sq + 16, border: `4px solid ${DC.navy}`, borderRadius: 10, boxSizing: "border-box" }} />
          </div>
          <div style={{ display: "flex", gap: 28, marginTop: 20, fontSize: 21, color: DC.muted }}>
            <span><span style={{ display: "inline-block", width: 18, height: 18, background: DC.red, borderRadius: 4, marginRight: 8, verticalAlign: -2 }} />有爭議（25 題）</span>
            <span><span style={{ display: "inline-block", width: 18, height: 18, border: `3px solid ${DC.navy}`, borderRadius: 4, marginRight: 8, verticalAlign: -3, boxSizing: "border-box" }} />模型排前 10 名</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ fontSize: 26, fontWeight: 700, color: DC.navy }}>抓到率（Recall@10%）</div>
          <div style={{ fontSize: 28, lineHeight: 1.6, color: DC.ink }}>
            ＝ 前 10 題裡的爭議題 ÷ 全部爭議題
            <br />＝ <b style={{ color: DC.red }}>5</b> ÷ <b style={{ color: DC.red }}>25</b> ＝ <b style={{ fontSize: 48, color: DC.navy }}>20%</b>
          </div>
          <div style={{ fontSize: 24, color: DC.muted, lineHeight: 1.5, borderTop: `1px solid ${DC.border}`, paddingTop: 18 }}>
            隨便挑：大約 <b style={{ color: DC.ink }}>10%</b>
            <br />
            （看 10% 的題，只抓到 10% 的爭議）
          </div>
        </div>
      </div>
      <div style={{ borderTop: `2px solid ${DC.border}`, paddingTop: 14, fontSize: 22, lineHeight: 1.7, color: DC.muted }}>
        <b style={{ color: DC.body }}>為什麼不用準確率：</b>人力只夠看前 10%，後面排得再準也用不到
        <br />
        <b style={{ color: DC.body }}>怎麼比：</b>同一批題目重做 5 次，每次換一組「前兩人」，兩個方法逐次配對比較
      </div>
    </div>
  );
}

// ── 4 難題 ──────────────────────────────────────────────────

// 一條按比例畫的長條：1,588（33.5%）對 3,153（66.5%），數字取自研究規格（reveal seed 0）。

function RoutingPage({ area }: CustomSlideProps) {
  const seg = { display: "flex", flexDirection: "column" as const, justifyContent: "center", padding: "0 28px", gap: 6 };
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", justifyContent: "center", gap: 28, fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ fontSize: 28, fontWeight: 700, color: DC.ink }}>
        測試集 <span style={{ color: DC.navy }}>4,741</span> 題，先看前兩人一不一致
      </div>
      <div style={{ display: "flex", height: 150, borderRadius: 14, overflow: "hidden" }}>
        <div style={{ ...seg, width: "33.5%", background: DC.border, color: DC.body }}>
          <div style={{ fontSize: 24 }}>前兩人不一致</div>
          <div style={{ fontSize: 36, fontWeight: 700 }}>
            1,588 題 <span style={{ fontSize: 22, fontWeight: 400 }}>（33.5%）</span>
          </div>
        </div>
        <div style={{ ...seg, width: "66.5%", background: DC.navy, color: DC.white }}>
          <div style={{ fontSize: 24 }}>前兩人一致</div>
          <div style={{ fontSize: 36, fontWeight: 700 }}>
            3,153 題 <span style={{ fontSize: 22, fontWeight: 400 }}>（66.5%）</span>
          </div>
        </div>
      </div>
      <div style={{ display: "flex" }}>
        <div style={{ width: "33.5%", padding: "0 28px", fontSize: 26, lineHeight: 1.6, color: DC.muted }}>
          ↓<br />
          一定有爭議
          <br />
          不用模型，<b style={{ color: DC.body }}>直接送檢查</b>
        </div>
        <div style={{ width: "66.5%", padding: "0 28px", fontSize: 26, lineHeight: 1.6, color: DC.ink }}>
          <span style={{ color: DC.navy }}>↓</span>
          <br />
          其中 <b style={{ color: DC.red, fontSize: 34 }}>24.7%</b> 其實有爭議
          <br />→ <b style={{ color: DC.navy }}>模型排序，取前 10%＝315 題</b>
          <span style={{ marginLeft: 16, padding: "4px 14px", borderRadius: 8, background: DC.goldSoft, color: DC.goldInk, fontWeight: 700, fontSize: 22 }}>這就是要解的難題</span>
        </div>
      </div>
    </div>
  );
}

// ── 02 數據收集 ─────────────────────────────────────────────
// 數字取自 Dataset Card：來源與授權見 1.1，標註數分組見 3.3（去重前）。

const SOURCE_FACTS: { k: string; v: ReactNode }[] = [
  { k: "來源", v: <>GoEmotions（Google Research）<br />Reddit 留言，Apache-2.0 授權</> },
  { k: "整理", v: <>TID-8 goemotions-atr<br />27 種情緒壓成 正面／負面／模糊／中立</> },
  { k: "特點", v: <>保留<b>每個人各自的答案</b>（多數資料集只給投票結果）<br />下載後丟掉 author 欄位</> },
];

const SOURCE_COUNTS = [
  { k: "1 人", n: "1,877" },
  { k: "2 人", n: "6,103" },
  { k: "3 人", n: "31,766", main: true },
  { k: "4 人", n: "5,533" },
  { k: "5 人", n: "12,424" },
];

function SourcePage({ area }: CustomSlideProps) {
  const row = { display: "flex", justifyContent: "space-between", padding: "12px 28px", borderTop: `1px solid ${DC.border}` };
  return (
    <div style={{ height: area.h, display: "flex", gap: 64, alignItems: "center", fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 36 }}>
        {SOURCE_FACTS.map((f) => (
          <div key={f.k} style={{ display: "flex", gap: 28, alignItems: "baseline" }}>
            <div style={{ width: 80, flex: "none", fontSize: 30, fontWeight: 700, color: DC.navy }}>{f.k}</div>
            <div style={{ fontSize: 28, lineHeight: 1.5, color: DC.ink }}>{f.v}</div>
          </div>
        ))}
      </div>
      <div style={{ width: 500, flex: "none", border: `1px solid ${DC.border}`, borderRadius: 12, overflow: "hidden", fontSize: 26 }}>
        <div style={{ ...row, borderTop: undefined, background: DC.navySoft, color: DC.navy, fontWeight: 700, borderBottom: `2px solid ${DC.navy}` }}>
          <span>幾人標</span>
          <span>題數</span>
        </div>
        {SOURCE_COUNTS.map((c) => (
          <div
            key={c.k}
            style={{
              ...row,
              background: c.main ? DC.navySoft : DC.white,
              color: c.main ? DC.navy : DC.muted,
              fontWeight: c.main ? 700 : 400,
              borderLeft: c.main ? `6px solid ${DC.navy}` : "6px solid transparent",
            }}
          >
            <span>
              {c.k}
              {c.main && <span style={{ fontSize: 20, marginLeft: 12 }}>最多，後面只用這些</span>}
            </span>
            <span style={{ fontFamily: MONO }}>{c.n}</span>
          </div>
        ))}
        <div style={{ ...row, borderTop: `2px solid ${DC.line}`, color: DC.ink, fontWeight: 700 }}>
          <span>合計</span>
          <span style={{ fontFamily: MONO }}>57,703</span>
        </div>
      </div>
    </div>
  );
}

// ── 03 資料分析 ─────────────────────────────────────────────
// 左圖取自 Dataset Card 3.3；右圖取自研究規格 8.4（同意標籤先驗，訓練集）。

const BY_COUNT = [
  { k: "1 人", r: 0.0 },
  { k: "2 人", r: 30.7 },
  { k: "3 人", r: 49.7 },
  { k: "4 人", r: 88.1 },
  { k: "5 人", r: 85.5 },
];

const LOOKUP = [
  { label: "都說中立", rate: 43.8 },
  { label: "都說模糊", rate: 34.7 },
  { label: "都說負面", rate: 22.0 },
  { label: "都說正面", rate: 12.1 },
];

function AnalysisPage({ dark, live, area }: CustomSlideProps) {
  const half = (area.w - DGAP.lg) / 2;
  return (
    <div style={{ display: "flex", gap: DGAP.lg, height: area.h }}>
      <Chart
        dark={dark}
        live={live}
        heading="發現 1：標越多人的題，越常有爭議（%）"
        variant="bar"
        data={BY_COUNT}
        categoryKey="k"
        series={[{ key: "r", label: "有爭議的比例", tone: "orange" }]}
        unit="%"
        width={half}
        height={area.h}
        style={{ flex: "none" }}
      />
      <Chart
        dark={dark}
        live={live}
        heading="發現 2：前兩人都說…，最後有爭議的比例（%）"
        variant="bar"
        data={LOOKUP}
        categoryKey="label"
        series={[{ key: "rate", label: "有爭議的比例", tone: "blue" }]}
        unit="%"
        width={half}
        height={area.h}
        style={{ flex: "none" }}
      />
    </div>
  );
}

// ── 03 前處理 ───────────────────────────────────────────────

// 漏斗表：長條寬度與題數成比例（57,703 為 100%）；切分列畫 70／15／15 三段，藏答案列畫 2 露 1 藏。

type PrepRow = { step: string; left: string; bar: ReactNode; why: ReactNode; tone?: "gold" };

const BAR_H = 26;
const barBox = (pct: number, color: string) => (
  <div style={{ width: `${pct}%`, height: BAR_H, background: color, borderRadius: 4 }} />
);

const PREP_ROWS: PrepRow[] = [
  { step: "下載", left: "57,703 題", bar: barBox(100, DC.line), why: "每題 1 到 5 人標" },
  {
    step: "只留恰好 3 人標",
    left: "31,766 題",
    bar: barBox(55, DC.navy),
    why: (
      <>
        1–2 人：湊不出第三人
        <br />
        <span style={{ color: DC.red, fontWeight: 700 }}>4–5 人：人數洩漏答案（85% 以上有爭議）</span>
      </>
    ),
  },
  { step: "去掉重複文字", left: "31,603 題", bar: barBox(54.8, DC.navy), why: "去掉 163 筆" },
  {
    step: "以題目為單位切分",
    left: "70／15／15",
    bar: (
      <div style={{ width: "54.8%", display: "flex", gap: 3 }}>
        {[["70%", DC.navy], ["15%", DC.muted], ["15%", DC.gold]].map(([w, c], i) => (
          <div key={i} style={{ width: w, height: BAR_H, background: c, borderRadius: 4 }} />
        ))}
      </div>
    ),
    why: "訓練／驗證／測試，同一題不跨兩邊",
  },
  {
    step: "藏答案",
    left: "露 2 藏 1",
    bar: (
      <div style={{ display: "flex", gap: 6 }}>
        {[0, 1].map((i) => (
          <div key={i} style={{ width: 44, height: BAR_H, background: DC.navy, borderRadius: 4 }} />
        ))}
        <div style={{ width: 44, height: BAR_H, background: DC.goldSoft, border: `2px dashed ${DC.gold}`, borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box" }}>
          <Lock size={16} color={DC.goldInk} />
        </div>
      </div>
    ),
    why: "隨機挑哪兩人露出，換 5 組重做",
    tone: "gold",
  },
];

function PrepPage({ area }: CustomSlideProps) {
  const head = { fontSize: 22, color: DC.muted, fontWeight: 700 };
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", justifyContent: "center", fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ display: "grid", gridTemplateColumns: "300px 1fr 560px", columnGap: 32, alignItems: "center" }}>
        <div style={head}>步驟</div>
        <div style={head}>剩下</div>
        <div style={head}>為什麼</div>
        {PREP_ROWS.map((r) => {
          const cell = {
            borderTop: `1px solid ${DC.border}`,
            padding: "12px 0",
            alignSelf: "stretch",
            display: "flex",
            flexDirection: "column" as const,
            justifyContent: "center",
            background: r.tone === "gold" ? DC.goldSoft : undefined,
          };
          return (
            <Fragment key={r.step}>
              <div style={{ ...cell, fontSize: 28, fontWeight: 700, color: DC.ink, paddingLeft: 12 }}>{r.step}</div>
              <div style={{ ...cell, gap: 8 }}>
                <div style={{ fontSize: 32, fontWeight: 700, color: r.tone === "gold" ? DC.goldInk : DC.navy, fontVariantNumeric: "tabular-nums" }}>{r.left}</div>
                {r.bar}
              </div>
              <div style={{ ...cell, fontSize: 24, lineHeight: 1.5 }}>{r.why}</div>
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}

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

function DataPage({ area }: CustomSlideProps) {
  const cell = { padding: "5px 10px", borderBottom: `1px solid ${DC.border}`, verticalAlign: "top" as const, lineHeight: 1.35 };
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 64px 1.12fr", alignItems: "start", height: area.h, gap: 0 }}>
      <DataTable
        title="前處理前：一列 ＝ 一個人的一份標註"
        sub="193,633 列 × 41 欄（另有 author、subreddit、27 個情緒 0／1 欄…）"
        head={["uid", "question（留言）", "標註者", "answer"]}
        widths={["16%", "50%", "14%", "20%"]}
      >
        {RAW_ROWS.map((r, i) => {
          const first = Boolean(r.text);
          const style = {
            ...cell,
            borderTop: first && i > 0 ? `2px solid ${DC.line}` : undefined,
            color: r.out ? DC.muted : undefined,
            textDecoration: r.out ? "line-through" : undefined,
            background: r.out ? DC.redSoft : undefined,
          };
          return (
            <tr key={i}>
              <td style={{ ...style, fontFamily: MONO, fontSize: 16 }}>{first ? r.id : "〃"}</td>
              <td style={style}>{r.text ?? "〃"}</td>
              <td style={{ ...style, fontFamily: MONO, fontSize: 16 }}>{r.who}</td>
              <td style={{ ...style, fontFamily: MONO, fontSize: 16 }}>{r.ans}</td>
            </tr>
          );
        })}
      </DataTable>
      <div style={{ alignSelf: "center", textAlign: "center", color: DC.navy, fontSize: 44, fontWeight: 700 }}>→</div>
      <DataTable
        title="前處理後：一列 ＝ 一題"
        sub="31,603 列；模型只看「留言 ＋ 露出的 2 份」，第 3 份只用來算答案"
        head={["留言", "露出 2 份", "藏起", "有爭議", "切分"]}
        widths={["37%", "20%", "19%", "11%", "13%"]}
      >
        {ITEM_ROWS.map((r) => {
          const bg = r.tone === "gold" ? DC.goldSoft : undefined;
          const style = { ...cell, background: bg, borderTop: `2px solid ${DC.line}` };
          return (
            <Fragment key={r.id}>
              <tr>
                <td style={style}>{r.text}</td>
                <td style={{ ...style, fontFamily: MONO, fontSize: 16 }}>
                  {r.shown[0]}
                  <br />
                  {r.shown[1]}
                </td>
                <td style={{ ...style, fontFamily: MONO, fontSize: 16, color: DC.goldInk, whiteSpace: "nowrap" }}><Lock size={14} style={{ marginRight: 4, verticalAlign: -1 }} />{r.hidden}</td>
                <td style={{ ...style, fontWeight: 700, fontSize: 22, color: r.z ? DC.red : DC.muted }}>{r.z}</td>
                <td style={{ ...style, fontFamily: MONO, fontSize: 16 }}>{r.split}</td>
              </tr>
              <tr>
                <td colSpan={5} style={{ ...cell, background: bg, paddingTop: 0, fontSize: 16, color: r.tone === "gold" ? DC.goldInk : DC.muted, fontWeight: r.tone === "gold" ? 700 : 400 }}>
                  ↳ {r.note}
                </td>
              </tr>
            </Fragment>
          );
        })}
        <tr>
          <td colSpan={5} style={{ ...cell, borderTop: `2px solid ${DC.line}`, background: DC.redSoft, color: DC.muted, fontSize: 16 }}>
            eesvtkt：5 人標，人數會洩漏答案 → 整題排除，不會出現在這張表
          </td>
        </tr>
      </DataTable>
    </div>
  );
}

// ── 6 方法 ──────────────────────────────────────────────────
// 查表的四列分歧率取自研究規格 8.4（同意標籤先驗）。

// 表格：方法 4、5 各只和方法 3 差一格，那一格用金底標出。

type MethodRow = { n: string; name: string; text: string; clf: string; train: string; base?: boolean; changed?: "text" | "clf"; tag?: string };

const METHOD_ROWS: MethodRow[] = [
  { n: "1", name: "隨便排", text: "—（什麼都不看）", clf: "—", train: "不用", base: true },
  { n: "2", name: "查表", text: "—（只看前兩人同意哪個標籤）", clf: "—", train: "不用", base: true },
  { n: "3", name: "字詞統計＋邏輯迴歸", text: "TF-IDF：出現哪些字", clf: "邏輯迴歸", train: "要" },
  { n: "4", name: "字詞統計＋梯度提升樹", text: "TF-IDF", clf: "梯度提升樹", train: "要", changed: "clf", tag: "換分類器" },
  { n: "5", name: "語意向量＋邏輯迴歸", text: "BGE-M3：整句的意思", clf: "邏輯迴歸", train: "要", changed: "text", tag: "換看文字的方式" },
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
            padding: "20px 14px",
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
              <div style={{ ...base, fontWeight: 700 }}>{r.name}</div>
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

const ARCH_STEPS: { n: string; k: string; sub: [string, string] }[] = [
  { n: "①", k: "取得資料", sub: ["只留 3 人標", "31,603 題"] },
  { n: "②", k: "切分、藏答案", sub: ["70／15／15", "露 2 藏 1"] },
  { n: "③", k: "留言變數字", sub: ["TF-IDF 或", "語意向量"] },
  { n: "④", k: "五種方法", sub: ["GridSearchCV", "調參"] },
  { n: "⑤", k: "評分、錯誤分析", sub: ["抓到率 R@10%", "在難題上比"] },
];

function ArchPage({ area }: CustomSlideProps) {
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", justifyContent: "center", gap: 56, fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ display: "flex", alignItems: "stretch", gap: 10 }}>
        {ARCH_STEPS.map((s, i) => (
          <Fragment key={s.k}>
            {i > 0 && <div style={{ alignSelf: "center", fontSize: 34, fontWeight: 700, color: DC.navy }}>→</div>}
            <div
              style={{
                flex: 1,
                border: `2px solid ${DC.navy}`,
                borderRadius: 14,
                background: DC.white,
                padding: "20px 18px",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div style={{ fontSize: 30, fontWeight: 700, color: DC.ink, whiteSpace: "nowrap" }}>
                <span style={{ color: DC.navy, marginRight: 6 }}>{s.n}</span>
                {s.k}
              </div>
              <div style={{ fontSize: 22, color: DC.muted, lineHeight: 1.45 }}>
                {s.sub[0]}
                <br />
                {s.sub[1]}
              </div>
            </div>
          </Fragment>
        ))}
      </div>
      <div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            background: DC.goldSoft,
            border: `2px solid ${DC.gold}`,
            borderRadius: 14,
            padding: "22px 32px",
            fontSize: 28,
            color: DC.ink,
          }}
        >
          <Lock size={34} color={DC.goldInk} />
          <b style={{ color: DC.goldInk }}>第三人的答案</b>
          <span>② 藏起來</span>
          <span style={{ color: DC.red, fontWeight: 700 }}>──✕ 不能當特徵──</span>
          <span>只在 ⑤ 評分時拿出來對答案</span>
        </div>
        <div style={{ fontSize: 22, color: DC.muted, marginTop: 14, paddingLeft: 32 }}>另有 91 項自動測試，檢查答案沒被偷看、結果可以重現</div>
      </div>
    </div>
  );
}

// 訓練流程：同一則留言（ed8cext）一步步變成分數。
// 機率與名次是 2026-12-14 用 best_params.json 的 BGE-M3＋LR 參數重訓（不重新調參）、
// reveal seed 0、hard 範圍 3,153 題算出；5 seed 平均 R@10% 重現為 21.8，與研究規格一致。
// 前兩人都說正面的翻盤率 12.1% 取自研究規格 8.4（同意標籤先驗）。

const FLOW_ROWS: { n: string; k: string; v: ReactNode; gold?: boolean }[] = [
  {
    n: "①",
    k: "原始留言",
    v: (
      <span style={{ fontStyle: "italic", fontFamily: "'Inter', 'Helvetica Neue', Arial, sans-serif", color: DC.ink }}>
        “I instinctively thought that meant ‘That's gotta hurt’”
      </span>
    ),
  },
  {
    n: "②",
    k: "變成數字",
    v: (
      <>
        字詞統計 TF-IDF：<b>31,451</b> 個數字（每個字或兩字詞一欄）
        <br />
        或 語意向量 BGE-M3：<b>1,024</b> 個 → PCA 壓成 <b>64</b> 個
      </>
    ),
  },
  { n: "③", k: "加上前兩人", v: <>＋ positive、positive（共 <b>8</b> 個特徵）</> },
  {
    n: "④",
    k: "邏輯迴歸",
    v: (
      <>
        有爭議的機率 <b style={{ fontSize: 34 }}>0.146</b> → 測試集 3,153 題中第 <b style={{ fontSize: 34 }}>1,824</b> 名
      </>
    ),
    gold: true,
  },
];

function FlowPage({ area }: CustomSlideProps) {
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", justifyContent: "center", gap: 18, fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", columnGap: 32 }}>
        <div style={{ fontSize: 22, color: DC.muted, fontWeight: 700, paddingBottom: 10 }}>步驟</div>
        <div style={{ fontSize: 22, color: DC.muted, fontWeight: 700, paddingBottom: 10 }}>這則留言變成…</div>
        {FLOW_ROWS.map((r) => {
          const cell = {
            borderTop: `1px solid ${DC.border}`,
            padding: "20px 12px",
            display: "flex",
            alignItems: "center",
            background: r.gold ? DC.goldSoft : undefined,
          };
          return (
            <Fragment key={r.n}>
              <div style={{ ...cell, fontSize: 30, fontWeight: 700, color: r.gold ? DC.goldInk : DC.ink }}>
                <span style={{ color: r.gold ? DC.goldInk : DC.navy, marginRight: 10 }}>{r.n}</span>
                {r.k}
              </div>
              <div style={{ ...cell, fontSize: 27, lineHeight: 1.55, color: r.gold ? DC.goldInk : DC.body }}>
                <div>{r.v}</div>
              </div>
            </Fragment>
          );
        })}
      </div>
      <div style={{ fontSize: 22, color: DC.muted, paddingLeft: 12 }}>
        前 10%（315 題）的門檻是 0.447，<b style={{ color: DC.red }}>這題沒抓到</b>：前兩人都說正面的題，本來只有 12.1% 會翻盤
      </div>
    </div>
  );
}

// ── 04 超參數調整 ───────────────────────────────────────────
// 格線取自 src/splitsense/models.py；最佳參數、CV 分數與耗時取自研究規格 8.4.1。

// 表格：一列一個模型；CV 與測試兩欄並排，看得出沒有過擬合。

const TUNE_ROWS: { name: string; grid: ReactNode; cost: string; best: ReactNode; cv: string; test: string }[] = [
  {
    name: "字詞統計＋邏輯迴歸",
    grid: <>C（6 個值）× class_weight（2）</>,
    cost: "12 組・13 秒",
    best: <>C＝0.003、不加權</>,
    cv: "19.4",
    test: "19.3",
  },
  {
    name: "字詞統計＋梯度提升樹",
    grid: <>learning_rate（2）× max_depth（2）</>,
    cost: "4 組・111 秒",
    best: <>0.05、深度 3</>,
    cv: "20.4",
    test: "19.4",
  },
  {
    name: "語意向量＋邏輯迴歸",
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

function TunePage({ area }: CustomSlideProps) {
  const cols = "290px 1fr 190px 250px 90px 90px";
  const head = { fontSize: 21, color: DC.navy, fontWeight: 700, padding: "12px 14px", background: DC.navySoft, borderBottom: `2px solid ${DC.navy}` };
  const cell = { padding: "20px 14px", borderTop: `1px solid ${DC.border}`, fontSize: 23, lineHeight: 1.45, display: "flex", alignItems: "center" };
  const num = { ...cell, fontSize: 30, fontWeight: 700, color: DC.navy, justifyContent: "flex-end" as const };
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", justifyContent: "center", gap: 20, fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ display: "grid", gridTemplateColumns: cols, border: `1px solid ${DC.border}`, borderRadius: 12, overflow: "hidden" }}>
        {["模型", "試了哪些參數", "組數／時間", "最佳", "CV", "測試"].map((h, i) => (
          <div key={h} style={{ ...head, textAlign: i >= 4 ? "right" : "left" }}>
            {h}
          </div>
        ))}
        {TUNE_ROWS.map((r) => (
          <Fragment key={r.name}>
            <div style={{ ...cell, fontWeight: 700, color: DC.ink }}>{r.name}</div>
            <div style={cell}>{r.grid}</div>
            <div style={{ ...cell, color: DC.muted }}>{r.cost}</div>
            <div style={{ ...cell, color: DC.ink }}>{r.best}</div>
            <div style={num}>{r.cv}</div>
            <div style={num}>{r.test}</div>
          </Fragment>
        ))}
      </div>
      <div style={{ fontSize: 22, color: DC.muted }}>
        GridSearchCV ＋ GroupKFold 5 折，以題目分組；只在訓練集內調，測試集最後才看一次。分數為抓到率 R@10%（%）
      </div>
    </div>
  );
}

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

function IterPage({ dark, area }: CustomSlideProps) {
  const rightW = 500;
  return (
    <div style={{ display: "flex", gap: DGAP.lg, height: area.h }}>
      <LineFig
        width={area.w - rightW - DGAP.lg}
        height={area.h}
        title="每一輪的 log loss（越低越好）"
        xLabel="訓練輪數（每一輪加一棵樹）"
        yLabel="log loss"
        x={[0, 300]}
        xTicks={[0, 50, 100, 150, 200, 250, 300].map((v) => ({ v, label: String(v) }))}
        y={[0.43, 0.56]}
        yTicks={[0.44, 0.46, 0.48, 0.5, 0.52, 0.54, 0.56]}
        yFmt={(v) => v.toFixed(2)}
        series={[
          { label: "訓練資料", color: DC.gold, dashed: true, pts: GB_LOSS.map(([i, tr]) => [i, tr]) },
          { label: "驗證資料", color: DC.navy, pts: GB_LOSS.map(([i, , va]) => [i, va]) },
        ]}
        markers={[{ x: 251, label: "驗證最低：第 251 輪", anchor: "end" }]}
      />
      <Rows
        dark={dark}
        items={[
          { icon: "trend-up", k: "前 50 輪", v: "兩條一起快速下降，每多一棵樹都有學到東西" },
          { icon: "clock", k: "100 輪之後", v: "驗證 loss 幾乎不動（0.476 → 0.474），訓練 loss 繼續降" },
          { icon: "alert", k: "兩條線分開", v: "模型開始背訓練資料，這是過擬合的前兆", tone: "orange" },
          { icon: "target", k: "抓到率", v: "驗證集在 20%–21.7% 之間晃，多訓練沒有更好" },
        ]}
        style={{ width: rightW, flex: "none" }}
      />
    </div>
  );
}

// 學習曲線：訓練題目取 10%–100%（100% ＝ 22,122 題），val split 上 5 個 reveal seed 的平均
const LEARN: { f: number; tfidf: number; bge: number }[] = [
  { f: 10, tfidf: 19.35, bge: 21.43 },
  { f: 25, tfidf: 21.04, bge: 21.69 },
  { f: 50, tfidf: 21.12, bge: 21.09 },
  { f: 75, tfidf: 20.65, bge: 20.91 },
  { f: 100, tfidf: 20.29, bge: 21.17 },
];

// C 的驗證曲線：字詞統計 ＋ 邏輯迴歸，GroupKFold 5 折的 CV 抓到率
const C_CURVE: { c: number; none: number; bal: number }[] = [
  { c: 0.001, none: 19.2, bal: 18.96 },
  { c: 0.003, none: 19.42, bal: 19.04 },
  { c: 0.01, none: 19.42, bal: 19.24 },
  { c: 0.1, none: 19.38, bal: 19.37 },
  { c: 1, none: 18.44, bal: 18.23 },
  { c: 10, none: 17.38, bal: 17.34 },
];

function LearnPage({ area }: CustomSlideProps) {
  const half = (area.w - DGAP.lg) / 2;
  const pct = (v: number) => `${v}%`;
  return (
    <div style={{ display: "flex", gap: DGAP.lg, height: area.h }}>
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
          { label: "字詞統計", color: DC.line, dots: true, pts: LEARN.map((r) => [r.f, r.tfidf]) },
          { label: "語意向量", color: DC.navy, dots: true, pts: LEARN.map((r) => [r.f, r.bge]) },
        ]}
      />
      <LineFig
        width={half}
        height={area.h}
        title="驗證曲線：C 太大，分數掉下來"
        xLabel="C（越大＝正則化越弱）"
        yLabel="CV 抓到率（%）"
        x={[0.001, 10]}
        xLog
        xTicks={[0.001, 0.01, 0.1, 1, 10].map((v) => ({ v, label: String(v) }))}
        y={[17, 20]}
        yTicks={[17, 17.5, 18, 18.5, 19, 19.5, 20]}
        yFmt={pct}
        series={[
          { label: "class_weight 無", color: DC.navy, dots: true, pts: C_CURVE.map((r) => [r.c, r.none]) },
          { label: "class_weight 平衡", color: DC.gold, dashed: true, dots: true, pts: C_CURVE.map((r) => [r.c, r.bal]) },
        ]}
        markers={[{ x: 0.003, label: "選 C＝0.003" }]}
      />
    </div>
  );
}

// ── 04 課堂技術對照（原工具頁）─────────────────────────────
// 套件名稱縮成最下方一行；時間等細節見研究規格 8.4.1、7.2.1。

const SKILL_ROWS: { k: string; use: string; page: string; star?: boolean }[] = [
  { k: "邏輯迴歸，輸出機率", use: "輸出「有爭議」的機率，再由高到低排序", page: "第 10 頁" },
  { k: "Pipeline ＋ GridSearchCV", use: "三個模型各自交叉驗證調參，以題目分組", page: "第 11 頁" },
  { k: "PCA 降維", use: "BGE-M3 1,024 → 64 維，維度和 C 一起調", page: "第 12 頁", star: true },
  { k: "多個模型並排比較", use: "五種方法比抓到率，重做 5 次逐次配對", page: "第 18、19 頁" },
  { k: "混淆矩陣、分類報告、誤判樣本", use: "門檻由驗證集決定，看誤報與漏掉", page: "第 20、21、23 頁" },
];

function StackPage({ area }: CustomSlideProps) {
  const cols = "480px 1fr 240px";
  const head = { fontSize: 22, color: DC.navy, fontWeight: 700, padding: "12px 22px", background: DC.navySoft, borderBottom: `2px solid ${DC.navy}` };
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", justifyContent: "center", gap: 18, fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ display: "grid", gridTemplateColumns: cols, border: `1px solid ${DC.border}`, borderRadius: 12, overflow: "hidden" }}>
        {["課堂學到", "專題怎麼用", "在哪一頁"].map((h) => (
          <div key={h} style={head}>
            {h}
          </div>
        ))}
        {SKILL_ROWS.map((r) => {
          const cell = {
            padding: "17px 22px",
            borderTop: `1px solid ${DC.border}`,
            display: "flex",
            alignItems: "center",
            background: r.star ? DC.goldSoft : DC.white,
          };
          return (
            <Fragment key={r.k}>
              <div style={{ ...cell, fontSize: 26, fontWeight: 700, color: r.star ? DC.goldInk : DC.ink }}>{r.k}</div>
              <div style={{ ...cell, fontSize: 24, color: DC.body }}>{r.use}</div>
              <div style={{ ...cell, fontSize: 22, color: DC.muted }}>{r.page}</div>
            </Fragment>
          );
        })}
      </div>
      <div style={{ fontSize: 23, color: DC.ink, padding: "4px 4px 0" }}>
        課堂上換特徵處理方式（挑像素 vs. PCA），分數差不多；專題換「文字怎麼變成數字」，
        <b style={{ color: DC.goldInk }}>+2.45、5 次全贏</b>
      </div>
      <div style={{ fontSize: 20, color: DC.muted, borderTop: `1px solid ${DC.border}`, paddingTop: 12 }}>
        工具：pandas・scikit-learn・BGE-M3（sentence-transformers、torch）・pytest 91 項・ruff・uv 鎖版本
      </div>
    </div>
  );
}

// ── 7 結果 ──────────────────────────────────────────────────

const RESULTS = [
  { m: "隨便排", r: 9.5 },
  { m: "查表", r: 18.5 },
  { m: "字詞統計", r: 19.3 },
  { m: "更複雜的模型", r: 19.4 },
  { m: "語意向量", r: 21.8 },
];

// 比照作業 6 的長條圖：標題註明測試集，數值標在長條上方。
function ResultsPage({ area }: CustomSlideProps) {
  const max = 25;
  const plotH = area.h - 150;
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ fontSize: 26, fontWeight: 700, color: DC.ink }}>抓到率 R@10%（測試集難題 3,153 題，5 次平均）</div>
      <div style={{ flex: 1, display: "flex", alignItems: "flex-end", gap: 56, padding: "0 40px", borderBottom: `2px solid ${DC.line}` }}>
        {RESULTS.map((d) => {
          const best = d.r === Math.max(...RESULTS.map((x) => x.r));
          const base = d.m === "隨便排";
          return (
            <div key={d.m} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
              <div style={{ fontSize: 40, fontWeight: 700, color: best ? DC.goldInk : base ? DC.muted : DC.navy }}>{d.r.toFixed(1)}%</div>
              <div style={{ width: "100%", height: (d.r / max) * plotH, background: best ? DC.gold : base ? DC.line : DC.navy, borderRadius: "6px 6px 0 0" }} />
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 56, padding: "12px 40px 0" }}>
        {RESULTS.map((d) => (
          <div key={d.m} style={{ flex: 1, textAlign: "center", fontSize: 24, fontWeight: 700, color: DC.ink }}>
            {d.m}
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
        heading="跟「字詞統計 ＋ 邏輯迴歸」比，每一次多抓到幾個百分點"
        variant="bar"
        data={PAIRED_DIFF}
        categoryKey="run"
        series={[
          { key: "gb", label: "換更複雜的模型", tone: "muted" },
          { key: "bge", label: "換成語意向量", tone: "blue" },
        ]}
        width={area.w}
        height={area.h - KPI_H - DGAP.md}
        style={{ flex: "none" }}
      />
      <Kpi
        dark={dark}
        items={[
          { label: "換成語意向量", value: "5／5", sub: "次都贏，平均多 2.45 個百分點", tone: "blue", emphasis: true },
          { label: "換更複雜的模型", value: "2／5", sub: "次贏，平均只多 0.05，跟沒換一樣" },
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
  const cell = 190;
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
        <CmFigure title="字詞統計 ＋ 邏輯迴歸" m={[[11050, 845], [3110, 786]]} sub={CM_SUB} />
        <CmFigure title="語意向量 ＋ 邏輯迴歸" m={[[11185, 710], [3105, 791]]} sub={CM_SUB} />
      </div>
      <div style={{ background: DC.goldSoft, border: `2px solid ${DC.gold}`, borderRadius: 12, padding: "12px 24px" }}>
        <div style={{ fontSize: 24, fontWeight: 700, color: DC.ink }}>抓到的一樣多（786 對 791），語意向量誤報少 135 題</div>
        <div style={{ fontSize: 19, color: DC.body, lineHeight: 1.6 }}>
          送去檢查的總數 1,631 → 1,501，少送 130 題；漏掉多是因為只送 10%：就算模型完美，最多也只能抓到約 40.7%
        </div>
      </div>
    </div>
  );
}

// ── 04 PCA 解釋變異量（比照作業 5）───────────────────────────
// 2026-12-14 由 scratchpad 腳本算出：PCA 以和 Pipeline 相同的訓練列（73,596 列 × 1,024 維，
// 5 個 reveal seed 疊加的 hard 訓練列）fit，svd_solver="full"。Pipeline 內 PCA(64) 實際總和 54.0%。

const PCA_CUM: [number, number][] = [
  [1, 5.5], [2, 8.2], [4, 12.1], [8, 18.7], [12, 23.9], [16, 28.0], [24, 34.5], [32, 39.7], [48, 47.8],
  [64, 54.1], [96, 63.6], [128, 70.7], [160, 76.3], [192, 80.8], [256, 87.5], [320, 92.0], [384, 95.0],
  [448, 96.9], [512, 98.0], [640, 99.1], [768, 99.6], [896, 99.9], [1024, 100.0],
];

function PcaPage({ area }: CustomSlideProps) {
  const rightW = 480;
  return (
    <div style={{ display: "flex", gap: DGAP.lg, height: area.h, fontFamily: FONT_TC }}>
      <LineFig
        width={area.w - rightW - DGAP.lg}
        height={area.h}
        title="累積解釋變異量（%）"
        xLabel="保留的主成分數（對數刻度）"
        yLabel="累積解釋變異量（%）"
        x={[1, 1024]}
        xLog
        xTicks={[1, 4, 16, 64, 256, 1024].map((v) => ({ v, label: String(v) }))}
        y={[0, 100]}
        yTicks={[0, 20, 40, 60, 80, 100]}
        series={[{ label: "BGE-M3 語意向量", color: DC.navy, dots: true, pts: PCA_CUM }]}
        markers={[
          { x: 64, label: "64 維：54%（選中）", anchor: "end" },
          { x: 256, label: "256 維：87%", anchor: "end" },
        ]}
      />
      <div style={{ width: rightW, flex: "none", display: "flex", flexDirection: "column", justifyContent: "center", gap: 26, color: DC.body }}>
        <div>
          <div style={{ fontSize: 22, color: DC.muted }}>交叉驗證在 64／128／256 維中選了</div>
          <div style={{ fontSize: 56, fontWeight: 700, color: DC.goldInk }}>64 維</div>
          <div style={{ fontSize: 24 }}>只保留 <b>54%</b> 的變異量，分數反而最好</div>
        </div>
        <div style={{ borderTop: `1px solid ${DC.border}`, paddingTop: 20, fontSize: 22, lineHeight: 1.6 }}>
          <b style={{ color: DC.navy }}>對照課堂的手寫數字</b>
          <br />
          64 → 40 維，保留 95.18%
          <br />
          <span style={{ color: DC.muted }}>文字的資訊分散得多；要 95% 得留 384 維</span>
        </div>
      </div>
    </div>
  );
}

// ── 05 分類報告（比照作業 3／4／5）──────────────────────────
// 由 artifacts/error_analysis/{tfidf,bge}/confusion_matrix.csv（5 次相加，門檻由驗證集取得）直接算出。

const REPORT_ROWS: { k: string; p: string; r: string; f: string; n: string; tfp?: string; hi?: boolean }[] = [
  { k: "0 一致", p: "0.78", r: "0.94", f: "0.85", n: "11,895" },
  { k: "1 有爭議", p: "0.53", r: "0.20", f: "0.29", n: "3,896", tfp: "0.48", hi: true },
];

function ReportPage({ area }: CustomSlideProps) {
  const cols = "260px repeat(4, 1fr)";
  const head = { fontSize: 22, color: DC.navy, fontWeight: 700, padding: "12px 20px", background: DC.navySoft, borderBottom: `2px solid ${DC.navy}`, textAlign: "right" as const };
  const cell = { padding: "18px 20px", borderTop: `1px solid ${DC.border}`, fontSize: 32, fontFamily: MONO, textAlign: "right" as const, color: DC.ink };
  return (
    <div style={{ height: area.h, display: "flex", flexDirection: "column", justifyContent: "center", gap: 22, fontFamily: FONT_TC, color: DC.body }}>
      <div style={{ fontSize: 24, fontWeight: 700, color: DC.ink }}>語意向量 ＋ 邏輯迴歸（測試集難題，5 次相加 15,791 題）</div>
      <div style={{ display: "grid", gridTemplateColumns: cols, border: `1px solid ${DC.border}`, borderRadius: 12, overflow: "hidden" }}>
        {["", "precision", "recall", "f1-score", "support"].map((h, i) => (
          <div key={i} style={head}>
            {h}
          </div>
        ))}
        {REPORT_ROWS.map((r) => (
          <Fragment key={r.k}>
            <div style={{ ...cell, fontFamily: FONT_TC, textAlign: "left", fontWeight: 700, fontSize: 26, background: r.hi ? DC.goldSoft : undefined }}>{r.k}</div>
            <div style={{ ...cell, background: r.hi ? DC.goldSoft : undefined, color: r.hi ? DC.goldInk : DC.ink, fontWeight: r.hi ? 700 : 400 }}>{r.p}</div>
            <div style={{ ...cell, background: r.hi ? DC.goldSoft : undefined }}>{r.r}</div>
            <div style={{ ...cell, background: r.hi ? DC.goldSoft : undefined }}>{r.f}</div>
            <div style={{ ...cell, background: r.hi ? DC.goldSoft : undefined, color: DC.muted }}>{r.n}</div>
          </Fragment>
        ))}
        <div style={{ ...cell, fontFamily: FONT_TC, textAlign: "left", fontWeight: 700, fontSize: 26, borderTop: `2px solid ${DC.line}` }}>accuracy</div>
        <div style={{ ...cell, borderTop: `2px solid ${DC.line}` }} />
        <div style={{ ...cell, borderTop: `2px solid ${DC.line}` }} />
        <div style={{ ...cell, borderTop: `2px solid ${DC.line}` }}>0.76</div>
        <div style={{ ...cell, borderTop: `2px solid ${DC.line}`, color: DC.muted }}>15,791</div>
      </div>
      <div style={{ fontSize: 22, lineHeight: 1.7, color: DC.muted }}>
        <b style={{ color: DC.goldInk }}>有爭議的 precision 0.53</b>：送去檢查的題有一半以上真的有爭議（字詞統計是 0.48）
        <br />
        <b style={{ color: DC.body }}>recall 只有 0.20</b>：預算只送 10%，上限約 0.41；accuracy 0.76 不能當指標，全猜「一致」也有 0.75
      </div>
    </div>
  );
}

// ── 05 誤判的留言（比照作業 3／5 的誤判樣本圖）──────────────────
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
    { k: "字詞統計", v: 48.2, c: DC.navy },
    { k: "語意向量", v: 52.7, c: DC.gold },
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

const FINAL_ROWS: { k: string; v: ReactNode; gold?: boolean }[] = [
  { k: "做到了", v: <>只看前兩人與文字，抓到率 <b>9.5% → 21.8%</b>；一張查表就拿到最好方法的 85%</> },
  {
    k: "建議",
    v: (
      <>
        先用查表；要上模型就<b style={{ color: DC.goldInk }}>換語意向量（+2.45，5／5）</b>，換分類器沒用（+0.05，2／5）
      </>
    ),
    gold: true,
  },
  { k: "學到", v: <>資料會偷給答案（標註人數）・分數會失靈（改在難題上比）・對照組要夠強（比查表）</> },
  { k: "還不夠", v: <>上限 40.7%，開場那則留言也沒抓到；下一步加入標註者歷史、做繁體中文資料</> },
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
            <div style={{ width: 110, flex: "none", fontSize: 28, fontWeight: 700, color: r.gold ? DC.goldInk : DC.navy }}>{r.k}</div>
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
      nav: "任務類型",
      num: "01",
      eyebrow: "問題描述",
      title: "任務類型：二元分類，再用機率排序",
      render: TaskTypePage,
    },
    {
      layout: "custom",
      nav: "整體架構",
      num: "01",
      eyebrow: "問題描述",
      title: "整體架構：資料從左到右走一遍",
      titleNote: "第三人的答案全程鎖起來",
      render: ArchPage,
    },
    {
      layout: "custom",
      nav: "數據收集",
      num: "02",
      eyebrow: "數據收集",
      title: "數據收集：GoEmotions，保留每個人各自的答案",
      render: SourcePage,
    },
    {
      layout: "custom",
      nav: "資料分析",
      num: "03",
      eyebrow: "資料分析與前處理",
      title: "資料分析：兩個發現",
      callout: {
        icon: "alert",
        tone: "warning",
        text: "發現 1：4–5 人標的題是「有爭議才加派人手」，人數本身就是答案，不能用。發現 2：前兩人同意哪個標籤，就是很強的線索。",
      },
      render: AnalysisPage,
    },
    {
      layout: "custom",
      nav: "前處理",
      num: "03",
      eyebrow: "資料分析與前處理",
      title: "前處理：只留 3 人標的題，切分後藏起第三份",
      render: PrepPage,
    },
    {
      layout: "custom",
      nav: "資料長相",
      num: "03",
      eyebrow: "資料分析與前處理",
      title: "資料長這樣：前處理前後各看幾筆",
      titleNote: "露出哪兩份以第 1 組隨機為例",
      render: DataPage,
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
      title: "訓練流程：一則留言怎麼變成一個分數",
      render: FlowPage,
    },
    {
      layout: "custom",
      nav: "超參數調整",
      num: "04",
      eyebrow: "模型訓練",
      title: "超參數調整：三個模型各自用交叉驗證選參數",
      render: TunePage,
    },
    {
      layout: "custom",
      nav: "PCA 降維",
      num: "04",
      eyebrow: "模型訓練",
      title: "PCA 降維：1,024 維壓成 64 維，只留一半的變異量",
      render: PcaPage,
    },
    {
      layout: "custom",
      nav: "訓練過程",
      num: "04",
      eyebrow: "模型訓練",
      title: "訓練過程：梯度提升樹一輪加一棵樹",
      titleNote: "邏輯迴歸一次算到收斂，沒有一輪一輪的過程",
      render: IterPage,
    },
    {
      layout: "custom",
      nav: "學習與驗證曲線",
      num: "04",
      eyebrow: "模型訓練",
      title: "學習曲線與驗證曲線",
      render: LearnPage,
    },
    {
      layout: "custom",
      nav: "課堂技術",
      num: "04",
      eyebrow: "模型訓練",
      title: "課堂學到的技術，專題用在哪",
      render: StackPage,
    },
    {
      layout: "custom",
      nav: "評估指標",
      num: "05",
      eyebrow: "模型評估",
      title: "評估指標：只看前 10%，抓到幾成",
      render: MetricPage,
    },
    {
      layout: "custom",
      nav: "評估範圍",
      num: "05",
      eyebrow: "模型評估",
      title: "前兩人已經吵了的直接送；難的是看起來一致的",
      titleNote: "後面的分數都在這 3,153 題上算",
      render: RoutingPage,
    },
    {
      layout: "custom",
      nav: "結果",
      num: "05",
      eyebrow: "模型評估",
      title: "語意向量最好，但查表已經拿到大部分",
      callout: {
        icon: "lightbulb",
        text: "隨便排只抓到 9.5%；一張查表就翻倍到 18.5%。字詞統計只多 0.8，語意向量多 3.2。",
      },
      render: ResultsPage,
    },
    {
      layout: "custom",
      nav: "重做 5 次",
      num: "05",
      eyebrow: "模型評估",
      title: "重做 5 次：語意向量每次都贏，複雜模型時好時壞",
      titleNote: "每次隨機換一組「前兩人」",
      render: PairedPage,
    },
    {
      layout: "custom",
      nav: "混淆矩陣",
      num: "05",
      eyebrow: "模型評估",
      title: "混淆矩陣：抓到的一樣多，語意向量誤報較少",
      titleNote: "門檻由驗證集決定，5 次相加",
      render: ConfusionPage,
    },
    {
      layout: "custom",
      nav: "分類報告",
      num: "05",
      eyebrow: "模型評估",
      title: "分類報告：送去檢查的，一半以上真的有爭議",
      titleNote: "門檻由驗證集決定，5 次相加",
      render: ReportPage,
    },
    {
      layout: "custom",
      nav: "錯誤分析",
      num: "05",
      eyebrow: "模型評估",
      title: "錯誤分析：語意向量在同一群裡挑得比較準",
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
  ],
};

export default deck;
