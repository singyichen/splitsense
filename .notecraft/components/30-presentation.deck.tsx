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
import { Chart, Kpi, Rows } from "@/components/deck/blocks";
import { Lock, Users } from "lucide-react";
import { C as DC, NodeDiagram } from "@notes/components/lib/node-diagram";
import type { DBoundary, DEdge, DNode, DNote } from "@notes/components/lib/node-diagram";

import PipelineContainerView from "@notes/components/pipeline-container-view";
import ScoringFlowView from "@notes/components/scoring-flow-view";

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

// 投影片上的節點圖：共用 lib/node-diagram（與 @ai-visualize 元件同一套畫法），不顯示說明面板。
function Diagram({
  dark,
  live,
  area,
  label,
  nodes,
  edges,
  boundaries,
  notes,
}: Pick<CustomSlideProps, "dark" | "live" | "area"> & {
  label: string;
  nodes: DNode[];
  edges: DEdge[];
  boundaries?: DBoundary[];
  notes?: DNote[];
}) {
  return (
    <Fit w={area.w} h={area.h} live={live} dark={dark} label={label.slice(0, 12)} base={1440} maxScale={2}>
      <NodeDiagram nodes={nodes} edges={edges} boundaries={boundaries} notes={notes} label={label} panel={false} />
    </Fit>
  );
}

// ── 2 問題 ──────────────────────────────────────────────────

const PROBLEM_NODES: DNode[] = [
  { id: "text", kind: "external", type: "一則 Reddit 留言", title: "要標情緒", sub: ["正面／負面／模糊／中立"], x: 16, y: 245, w: 240, h: 130 },
  { id: "a", kind: "step", type: "看得到", title: "第 1 人：中立", x: 330, y: 50, w: 260, h: 110 },
  { id: "b", kind: "step", type: "看得到", title: "第 2 人：中立", x: 330, y: 255, w: 260, h: 110 },
  { id: "c", kind: "gold", icon: Lock, type: "還沒標", title: "第 3 人：？", x: 330, y: 460, w: 260, h: 110 },
  { id: "model", kind: "emph", type: "要做的事", title: "猜第 3 人會不會不同", sub: ["只看留言 ＋ 前兩人"], x: 690, y: 235, w: 310, h: 150 },
  { id: "out", kind: "gold", icon: Users, type: "輸出", title: "可疑的先檢查", sub: ["人力有限，先看最可能", "有爭議的題目"], x: 1090, y: 235, w: 334, h: 150 },
  { id: "stat", kind: "bad", type: "只看前兩人吵不吵的話", title: "1／4", titleSize: 44, sub: ["前兩人一致的題，", "第 3 人其實會不同"], x: 1090, y: 20, w: 334, h: 180 },
  { id: "late", kind: "guard", type: "為什麼不等第 3 人", title: "標完才知道太晚", sub: ["要等三人都標完", "才知道有沒有爭議"], x: 1090, y: 430, w: 334, h: 150 },
];

const PROBLEM_EDGES: DEdge[] = [
  { from: "text", to: "a", pts: [[256, 285], [292, 285], [292, 105], [330, 105]] },
  { from: "text", to: "b", pts: [[256, 310], [330, 310]] },
  { from: "text", to: "c", pts: [[256, 335], [292, 335], [292, 515], [330, 515]], tone: "muted", dashed: true },
  { from: "a", to: "model", pts: [[590, 105], [640, 105], [640, 280], [690, 280]] },
  { from: "b", to: "model", pts: [[590, 310], [690, 310]] },
  { from: "c", to: "model", pts: [[590, 515], [640, 515], [640, 345], [690, 345]], label: "✕ 看不到", at: [650, 440, "start"], tone: "forbid" },
  { from: "model", to: "out", pts: [[1000, 310], [1090, 310]], label: "排序", at: [1045, 298, "middle"] },
];

function ProblemPage({ dark, live, area }: CustomSlideProps) {
  return (
    <Diagram
      dark={dark}
      live={live}
      area={area}
      nodes={PROBLEM_NODES}
      edges={PROBLEM_EDGES}
      label="問題：一則留言請三個人標。前兩人的答案看得到，第三人還沒標。模型只看留言和前兩人，猜第三人會不會給不同答案，再把可疑的排前面先檢查。前兩人一致的題目裡，有四分之一第三人其實會不同。"
    />
  );
}

// ── 01 任務類型 ─────────────────────────────────────────────
// 回答課程規範「屬於哪類任務？分類／回歸／降維／集群」。

const TASKTYPE_NODES: DNode[] = [
  { id: "cls", kind: "emph", type: "任務類型・本專題", title: "分類", sub: ["二元：第三人會不會不同", "1＝有爭議，0＝沒有"], x: 16, y: 20, w: 330, h: 170 },
  { id: "reg", kind: "weak", type: "不是", title: "回歸", sub: ["沒有連續數值要預測"], x: 376, y: 20, w: 330, h: 170 },
  { id: "dim", kind: "step", type: "用在前處理", title: "降維", sub: ["PCA：語意向量", "1,024 → 64 維"], x: 736, y: 20, w: 330, h: 170 },
  { id: "clu", kind: "weak", type: "不是", title: "集群", sub: ["有標準答案，不用分群"], x: 1096, y: 20, w: 328, h: 170 },
  { id: "in", kind: "external", type: "輸入", title: "留言 ＋ 前兩人", sub: ["第三人的答案藏起來"], x: 16, y: 400, w: 300, h: 150 },
  { id: "clf", kind: "emph", type: "分類器", title: "輸出爭議機率", sub: ["不只給 0／1，給 0 到 1"], x: 396, y: 400, w: 320, h: 150 },
  { id: "rank", kind: "step", type: "排序", title: "機率高的排前面", sub: ["當作檢查順序"], x: 796, y: 400, w: 300, h: 150 },
  { id: "top", kind: "gold", icon: Users, type: "人工檢查", title: "只看前 10%", sub: ["人力有限"], x: 1176, y: 400, w: 248, h: 150 },
];

const TASKTYPE_EDGES: DEdge[] = [
  { from: "cls", to: "clf", pts: [[181, 190], [181, 300], [556, 300], [556, 400]], label: "實作成", at: [368, 288, "middle"] },
  { from: "dim", to: "clf", pts: [[901, 190], [901, 330], [650, 330], [650, 400]], label: "特徵前處理", at: [776, 318, "middle"], tone: "muted", dashed: true },
  { from: "in", to: "clf", pts: [[316, 475], [396, 475]] },
  { from: "clf", to: "rank", pts: [[716, 475], [796, 475]], label: "機率", at: [756, 463, "middle"] },
  { from: "rank", to: "top", pts: [[1096, 475], [1176, 475]] },
];

function TaskTypePage({ dark, live, area }: CustomSlideProps) {
  return (
    <Diagram
      dark={dark}
      live={live}
      area={area}
      nodes={TASKTYPE_NODES}
      edges={TASKTYPE_EDGES}
      label="任務類型：分類。二元分類，預測第三人會不會給不同答案。不是回歸，也不是集群；降維只用在前處理，用 PCA 把語意向量從 1,024 維壓成 64 維。分類器輸出爭議機率，由高到低排序，人力只夠檢查前 10%。"
    />
  );
}

// ── 05 評估指標 ─────────────────────────────────────────────

const METRIC_NODES: DNode[] = [
  { id: "def", kind: "emph", type: "主要指標", title: "抓到率（Recall@10%）", sub: ["只看前 10% 時，抓到全部", "爭議題的幾成。越高越好"], x: 16, y: 30, w: 440, h: 190 },
  { id: "eg", kind: "guard", type: "舉例", title: "100 題，25 題有爭議", sub: ["檢查排名前 10 題，", "其中 5 題有爭議"], x: 530, y: 30, w: 410, h: 190 },
  { id: "res", kind: "step", type: "抓到率", title: "5／25 ＝ 20%", titleSize: 36, sub: ["隨便挑大約 10%：", "看 10% 只抓到 10%"], x: 1014, y: 30, w: 410, h: 190 },
  { id: "acc", kind: "weak", type: "為什麼不用準確率", title: "只在乎最前面", sub: ["人力只夠看前 10%，", "後面排得再準也用不到"], x: 16, y: 360, w: 680, h: 180 },
  { id: "eval", kind: "guard", type: "怎麼比", title: "同一批題目、重做 5 次", sub: ["每次隨機換一組「前兩人」，", "兩個方法逐次配對比較"], x: 744, y: 360, w: 680, h: 180 },
];

const METRIC_EDGES: DEdge[] = [
  { from: "def", to: "eg", pts: [[456, 125], [530, 125]] },
  { from: "eg", to: "res", pts: [[940, 125], [1014, 125]] },
];

function MetricPage({ dark, live, area }: CustomSlideProps) {
  return (
    <Diagram
      dark={dark}
      live={live}
      area={area}
      nodes={METRIC_NODES}
      edges={METRIC_EDGES}
      label="評估指標：抓到率 Recall@10%，只檢查排名前 10% 時抓到全部爭議題的幾成。例如 100 題有 25 題有爭議，前 10 題抓到 5 題，抓到率 20%；隨便挑大約 10%。不用準確率，因為人力只夠看前 10%。同一批題目重做 5 次，逐次配對比較。"
    />
  );
}

// ── 4 難題 ──────────────────────────────────────────────────

const ROUTING_NODES: DNode[] = [
  { id: "test", kind: "external", type: "測試集", title: "4,741 題", sub: ["每題已有前兩人的答案"], x: 16, y: 240, w: 250, h: 140 },
  { id: "gate", kind: "step", type: "分流", title: "前兩人一致嗎？", sub: ["只看露出的 2 份"], x: 340, y: 240, w: 270, h: 140 },
  { id: "no", kind: "weak", type: "不一致・33.5%", title: "1,588 題", sub: ["一定有爭議，不用模型"], x: 700, y: 30, w: 330, h: 140 },
  { id: "yes", kind: "emph", type: "一致・66.5%", title: "3,153 題", sub: ["其中 24.7% 其實有爭議", "這就是要解的難題"], x: 700, y: 420, w: 330, h: 170 },
  { id: "review", kind: "gold", icon: Users, type: "人工檢查", title: "送去複核", x: 1120, y: 240, w: 304, h: 140 },
  { id: "model", kind: "step", type: "模型排序", title: "取前 10%", sub: ["315 題"], x: 1120, y: 440, w: 304, h: 140 },
];

const ROUTING_EDGES: DEdge[] = [
  { from: "test", to: "gate", pts: [[266, 310], [340, 310]] },
  { from: "gate", to: "no", pts: [[610, 280], [655, 280], [655, 100], [700, 100]], label: "否", at: [665, 190, "start"], tone: "muted" },
  { from: "gate", to: "yes", pts: [[610, 340], [655, 340], [655, 505], [700, 505]], label: "是", at: [665, 430, "start"] },
  { from: "no", to: "review", pts: [[1030, 100], [1075, 100], [1075, 280], [1120, 280]], label: "直接送", at: [1085, 190, "start"], tone: "muted" },
  { from: "yes", to: "model", pts: [[1030, 510], [1120, 510]], label: "交給模型", at: [1075, 498, "middle"] },
  { from: "model", to: "review", pts: [[1272, 440], [1272, 380]], tone: "gold" },
];

function RoutingPage({ dark, live, area }: CustomSlideProps) {
  return (
    <Diagram
      dark={dark}
      live={live}
      area={area}
      nodes={ROUTING_NODES}
      edges={ROUTING_EDGES}
      label="分流：測試集 4,741 題先看前兩人一不一致。不一致的 1,588 題一定有爭議，直接送複核，不用模型。一致的 3,153 題裡有 24.7% 其實有爭議，交給模型排序，取前 10% 共 315 題送複核。"
    />
  );
}

// ── 02 數據收集 ─────────────────────────────────────────────
// 數字取自 Dataset Card：來源與授權見 1.1，標註數分組見 3.3（去重前）。

const SOURCE_NODES: DNode[] = [
  { id: "g", kind: "external", type: "原始資料・Google Research", title: "GoEmotions", sub: ["Reddit 留言・Apache-2.0", "27 種情緒、多標籤"], x: 16, y: 40, w: 340, h: 170 },
  { id: "tid", kind: "step", type: "整理版・TID-8 goemotions-atr", title: "壓成 4 類", sub: ["正面／負面／模糊／中立", "保留每位標註者的答案"], x: 440, y: 40, w: 420, h: 170 },
  { id: "dl", kind: "emph", type: "data.py・Hugging Face", title: "下載逐人標註", sub: ["丟掉 author 欄位（個資）", "多數資料集只給投票結果"], x: 944, y: 40, w: 480, h: 170 },
  { id: "n1", kind: "weak", type: "1 人標", title: "1,877 題", x: 46, y: 370, w: 250, h: 120 },
  { id: "n2", kind: "weak", type: "2 人標", title: "6,103 題", x: 318, y: 370, w: 250, h: 120 },
  { id: "n3", kind: "emph", type: "3 人標", title: "31,766 題", sub: ["最多"], x: 590, y: 360, w: 260, h: 140 },
  { id: "n4", kind: "weak", type: "4 人標", title: "5,533 題", x: 872, y: 370, w: 250, h: 120 },
  { id: "n5", kind: "weak", type: "5 人標", title: "12,424 題", x: 1144, y: 370, w: 250, h: 120 },
];

const SOURCE_EDGES: DEdge[] = [
  { from: "g", to: "tid", pts: [[356, 125], [440, 125]] },
  { from: "tid", to: "dl", pts: [[860, 125], [944, 125]] },
  { from: "dl", to: "n3", pts: [[1184, 210], [1184, 270], [720, 270], [720, 300]], label: "共 57,703 題，每題 1 到 5 人標", at: [952, 258, "middle"] },
];

function SourcePage({ dark, live, area }: CustomSlideProps) {
  return (
    <Diagram
      dark={dark}
      live={live}
      area={area}
      nodes={SOURCE_NODES}
      edges={SOURCE_EDGES}
      boundaries={[{ x: 16, y: 300, w: 1408, h: 250, label: "下載後：每題的標註人數不同", tone: "muted" }]}
      label="數據收集：原始資料是 Google Research 的 GoEmotions，Reddit 留言、27 種情緒多標籤、Apache-2.0 授權。TID-8 的 goemotions-atr 版本壓成正面、負面、模糊、中立 4 類，並保留每位標註者的答案。用 data.py 從 Hugging Face 下載，丟掉 author 欄位。共 57,703 題：1 人標 1,877 題、2 人 6,103 題、3 人 31,766 題、4 人 5,533 題、5 人 12,424 題。"
    />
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

const PREP_NODES: DNode[] = [
  { id: "raw", kind: "external", type: "下載的資料", title: "57,703 題", sub: ["每題 1 到 5 人標"], x: 16, y: 240, w: 240, h: 140 },
  { id: "gate", kind: "step", type: "依標註人數分", title: "幾個人標？", x: 320, y: 250, w: 240, h: 120 },
  { id: "few", kind: "weak", type: "1–2 人・排除", title: "湊不出第三人", sub: ["沒有答案可以猜"], x: 630, y: 20, w: 320, h: 140 },
  { id: "three", kind: "emph", type: "恰好 3 人・保留", title: "31,766 題", sub: ["一半有爭議"], x: 630, y: 240, w: 320, h: 140 },
  { id: "many", kind: "bad", type: "4–5 人・排除", title: "人數會洩漏答案", sub: ["有爭議才加派人手，", "85% 以上有爭議"], x: 630, y: 450, w: 320, h: 160 },
  { id: "dedup", kind: "step", type: "去重", title: "31,603 題", sub: ["去掉 163 筆重複文字"], x: 1040, y: 20, w: 384, h: 140 },
  { id: "split", kind: "step", type: "以題目為單位切", title: "70／15／15", sub: ["訓練、驗證、測試", "同一題不跨兩邊"], x: 1040, y: 230, w: 384, h: 160 },
  { id: "reveal", kind: "gold", icon: Lock, type: "藏答案", title: "露 2 份、藏 1 份", sub: ["隨機挑哪兩人露出，", "換 5 組重做"], x: 1040, y: 450, w: 384, h: 160 },
];

const PREP_EDGES: DEdge[] = [
  { from: "raw", to: "gate", pts: [[256, 310], [320, 310]] },
  { from: "gate", to: "few", pts: [[560, 285], [595, 285], [595, 90], [630, 90]], tone: "muted" },
  { from: "gate", to: "three", pts: [[560, 310], [630, 310]] },
  { from: "gate", to: "many", pts: [[560, 335], [595, 335], [595, 530], [630, 530]], tone: "muted" },
  { from: "three", to: "dedup", pts: [[950, 280], [995, 280], [995, 90], [1040, 90]] },
  { from: "dedup", to: "split", pts: [[1232, 160], [1232, 230]] },
  { from: "split", to: "reveal", pts: [[1232, 390], [1232, 450]] },
];

function PrepPage({ dark, live, area }: CustomSlideProps) {
  return (
    <Diagram
      dark={dark}
      live={live}
      area={area}
      nodes={PREP_NODES}
      edges={PREP_EDGES}
      label="前處理：57,703 題依標註人數分。1 到 2 人的湊不出第三人，排除；4 到 5 人的人數會洩漏答案，85% 以上有爭議，排除；只留恰好 3 人標的 31,766 題，去掉 163 筆重複文字剩 31,603 題，以題目為單位切成 70／15／15，再隨機露出 2 份、藏起 1 份，換 5 組重做。"
    />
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

const METHOD_NODES: DNode[] = [
  { id: "in", kind: "external", type: "輸入", title: "留言 ＋ 前兩人", x: 16, y: 250, w: 230, h: 120 },
  { id: "m1", kind: "weak", type: "方法 1・基準", title: "隨便排", sub: ["什麼都不看"], x: 320, y: 30, w: 290, h: 120 },
  { id: "m2", kind: "gold", type: "方法 2・不用訓練", title: "查表", sub: ["只看前兩人同意哪個標籤", "用上一章的發現 2"], x: 320, y: 220, w: 290, h: 180 },
  { id: "m3", kind: "step", type: "方法 3", title: "字詞統計＋邏輯迴歸", sub: ["TF-IDF：看出現哪些字"], x: 700, y: 235, w: 330, h: 150 },
  { id: "m4", kind: "step", type: "方法 4", title: "字詞統計＋梯度提升樹", sub: ["換更複雜的分類器"], x: 1110, y: 40, w: 314, h: 150 },
  { id: "m5", kind: "emph", type: "方法 5", title: "語意向量＋邏輯迴歸", sub: ["BGE-M3：整句話的意思"], x: 1110, y: 430, w: 314, h: 150 },
  { id: "cv", kind: "guard", type: "共同做法", title: "GridSearchCV", sub: ["交叉驗證選參數"], x: 700, y: 455, w: 330, h: 130 },
];

const METHOD_EDGES: DEdge[] = [
  { from: "in", to: "m1", pts: [[246, 280], [283, 280], [283, 90], [320, 90]], tone: "muted" },
  { from: "in", to: "m2", pts: [[246, 310], [320, 310]] },
  { from: "m2", to: "m3", pts: [[610, 310], [700, 310]], label: "加上文字", at: [655, 298, "middle"] },
  { from: "m3", to: "m4", pts: [[1030, 280], [1070, 280], [1070, 115], [1110, 115]], label: "換分類器", at: [1080, 225, "start"], tone: "muted" },
  { from: "m3", to: "m5", pts: [[1030, 340], [1070, 340], [1070, 505], [1110, 505]], label: "換看文字的方式", at: [1080, 415, "start"] },
  { from: "cv", to: "m3", pts: [[865, 455], [865, 385]], tone: "muted", dashed: true },
];

function MethodPage({ dark, live, area }: CustomSlideProps) {
  return (
    <Diagram
      dark={dark}
      live={live}
      area={area}
      nodes={METHOD_NODES}
      edges={METHOD_EDGES}
      label="五種方法：1 隨便排當基準；2 查表，不用訓練，只看前兩人同意哪個標籤；3 加上留言文字，字詞統計加邏輯迴歸；從 3 出發，4 換更複雜的分類器梯度提升樹，5 換看文字的方式用語意向量。調參都用 GridSearchCV。"
    />
  );
}

// ── 8 整體架構、9 模型流程 ─────────────────────────────────
// 兩張都是 @ai-visualize 元件（文件 docs/40-tech-stack.mdx 第 3 節同一份），投影片不顯示右側說明面板。

function ArchPage({ dark, live, area }: CustomSlideProps) {
  return (
    <Fit w={area.w} h={area.h} live={live} dark={dark} label="pipeline-container-view" base={1440} maxScale={2}>
      <PipelineContainerView panel={false} />
    </Fit>
  );
}

function FlowPage({ dark, live, area }: CustomSlideProps) {
  return (
    <Fit w={area.w} h={area.h} live={live} dark={dark} label="scoring-flow-view" base={1440} maxScale={2}>
      <ScoringFlowView panel={false} />
    </Fit>
  );
}

// ── 04 超參數調整 ───────────────────────────────────────────
// 格線取自 src/splitsense/models.py；最佳參數、CV 分數與耗時取自研究規格 8.4.1。

const TUNE_NODES: DNode[] = [
  { id: "cv", kind: "guard", type: "調參方式", title: "GridSearchCV ＋ GroupKFold（5 折）", sub: ["以題目分組；只在訓練集內調，測試集最後才看一次"], x: 16, y: 10, w: 1408, h: 120 },
  { id: "lr", kind: "step", type: "字詞統計＋邏輯迴歸", title: "12 組・13 秒", sub: ["C：0.001 到 10，6 個值", "class_weight：無／平衡", "最佳：C＝0.003、無", "CV 抓到率 19.4%"], x: 16, y: 200, w: 440, h: 220 },
  { id: "gb", kind: "step", type: "字詞統計＋梯度提升樹", title: "4 組・111 秒", sub: ["learning_rate：0.05／0.1", "max_depth：3／不限", "最佳：0.05、3", "CV 抓到率 20.4%"], x: 500, y: 200, w: 440, h: 220 },
  { id: "bge", kind: "emph", type: "語意向量＋邏輯迴歸", title: "72 組・395 秒", sub: ["PCA：64／128／256 維", "標準化 2 × C 6 × class_weight 2", "最佳：64 維、不標準化、C＝0.003", "CV 抓到率 20.1%"], x: 984, y: 200, w: 440, h: 220 },
  { id: "ok", kind: "gold", type: "檢查", title: "CV 和測試分數接近，沒有過擬合", sub: ["19.4 對 19.3、20.4 對 19.4；語意向量 20.1 對 21.8（最後用全部訓練資料重訓）"], x: 16, y: 480, w: 1408, h: 120 },
];

const TUNE_EDGES: DEdge[] = [
  { from: "cv", to: "lr", pts: [[236, 130], [236, 200]] },
  { from: "cv", to: "gb", pts: [[720, 130], [720, 200]] },
  { from: "cv", to: "bge", pts: [[1204, 130], [1204, 200]] },
  { from: "lr", to: "ok", pts: [[236, 420], [236, 480]], tone: "muted" },
  { from: "gb", to: "ok", pts: [[720, 420], [720, 480]], tone: "muted" },
  { from: "bge", to: "ok", pts: [[1204, 420], [1204, 480]], tone: "muted" },
];

function TunePage({ dark, live, area }: CustomSlideProps) {
  return (
    <Diagram
      dark={dark}
      live={live}
      area={area}
      nodes={TUNE_NODES}
      edges={TUNE_EDGES}
      label="超參數調整：GridSearchCV 加 GroupKFold 5 折，以題目分組，只在訓練集內調。字詞統計加邏輯迴歸試 12 組、13 秒，最佳 C＝0.003；梯度提升樹試 4 組、111 秒，最佳 learning_rate 0.05、max_depth 3；語意向量加邏輯迴歸試 72 組、395 秒，最佳 64 維、不標準化、C＝0.003。CV 和測試分數接近，沒有過擬合。"
    />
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

// ── 10 工具 ─────────────────────────────────────────────────
// 時間取自研究規格 8.4.1（調參）與 7.2.1（編碼）。

const STACK_NODES: DNode[] = [
  { id: "pd", kind: "step", type: "資料處理", title: "pandas", sub: ["NumPy・pyarrow"], x: 50, y: 90, w: 290, h: 150 },
  { id: "sk", kind: "emph", type: "機器學習・主力", title: "scikit-learn", sub: ["邏輯迴歸・梯度提升樹", "Pipeline・GridSearchCV"], x: 430, y: 90, w: 420, h: 170 },
  { id: "out", kind: "step", type: "評分與分析", title: "抓到率・錯誤分析", sub: ["字詞統計調參 13 秒（12 組）"], x: 960, y: 90, w: 440, h: 150 },
  { id: "bge", kind: "store", type: "sentence-transformers・torch", title: "BGE-M3", sub: ["筆電 Apple 晶片", "3 萬則編碼 248 秒"], x: 50, y: 380, w: 290, h: 170 },
  { id: "cost", kind: "gold", type: "語意向量的代價", title: "2.3 GB 模型", sub: ["調參 395 秒（72 組）", "只算一次，快取起來"], x: 430, y: 380, w: 420, h: 170 },
  { id: "qa", kind: "guard", type: "品質", title: "pytest 91 項・ruff", sub: ["防洩漏、確保可重現"], x: 960, y: 390, w: 440, h: 150 },
];

const STACK_EDGES: DEdge[] = [
  { from: "pd", to: "sk", pts: [[340, 160], [430, 160]], label: "資料表", at: [385, 148, "middle"] },
  { from: "sk", to: "out", pts: [[850, 160], [960, 160]], label: "分數", at: [905, 148, "middle"] },
  { from: "bge", to: "sk", pts: [[195, 380], [195, 310], [520, 310], [520, 260]], label: "1,024 維向量", at: [360, 298, "middle"] },
  { from: "bge", to: "cost", pts: [[340, 465], [430, 465]], tone: "gold" },
  { from: "qa", to: "sk", pts: [[1180, 390], [1180, 320], [760, 320], [760, 260]], label: "自動檢查", at: [970, 308, "middle"], tone: "muted", dashed: true },
];

function StackPage({ dark, live, area }: CustomSlideProps) {
  return (
    <Diagram
      dark={dark}
      live={live}
      area={area}
      nodes={STACK_NODES}
      edges={STACK_EDGES}
      boundaries={[{ x: 16, y: 14, w: 1408, h: 592, label: "Python 3.13・uv 鎖住所有版本，換台電腦也能重跑" }]}
      label="用到的工具：pandas 處理資料，交給主力 scikit-learn（邏輯迴歸、梯度提升樹、Pipeline、GridSearchCV）算出分數與錯誤分析。語意向量用 sentence-transformers 跑 BGE-M3，在筆電上編碼 3 萬則 248 秒，代價是 2.3 GB 模型、調參 395 秒。pytest 91 項與 ruff 自動檢查。全部用 uv 鎖住版本。"
    />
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

function ResultsPage({ dark, live, area }: CustomSlideProps) {
  return (
    <Chart
      dark={dark}
      live={live}
      heading="抓到率（%）：檢查前 10% 時，抓到全部爭議題的幾成"
      variant="bar"
      data={RESULTS}
      categoryKey="m"
      series={[{ key: "r", label: "抓到率", tone: "blue" }]}
      unit="%"
      width={area.w}
      height={area.h}
    />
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

function cmCells(prefix: string, x0: number, v: [string, string, string, string]): DNode[] {
  const w = 265;
  return [
    { id: `${prefix}tn`, kind: "step", type: "正確放過", title: v[0], titleSize: 34, x: x0, y: 80, w, h: 180 },
    { id: `${prefix}fp`, kind: "bad", type: "誤報", title: v[1], titleSize: 34, x: x0 + w + 10, y: 80, w, h: 180 },
    { id: `${prefix}fn`, kind: "weak", type: "漏掉", title: v[2], titleSize: 34, x: x0, y: 270, w, h: 180 },
    { id: `${prefix}tp`, kind: "emph", type: "抓到", title: v[3], titleSize: 34, x: x0 + w + 10, y: 270, w, h: 180 },
  ];
}

const CM_NODES: DNode[] = [
  ...cmCells("a", 150, ["11,050", "845", "3,110", "786"]),
  ...cmCells("b", 870, ["11,185", "710", "3,105", "791"]),
  {
    id: "diff",
    kind: "gold",
    type: "差別",
    title: "抓到的一樣多（786 對 791），語意向量誤報少 135 題",
    sub: ["送去檢查的總數 1,631 → 1,501，少送 130 題"],
    x: 16,
    y: 490,
    w: 1408,
    h: 120,
  },
];

const CM_NOTES: DNote[] = [
  { x: 420, y: 30, text: "字詞統計 ＋ 邏輯迴歸", anchor: "middle", size: 22, tone: "ink", bold: true },
  { x: 1140, y: 30, text: "語意向量 ＋ 邏輯迴歸", anchor: "middle", size: 22, tone: "navy", bold: true },
  { x: 282, y: 66, text: "預測：安全", anchor: "middle" },
  { x: 557, y: 66, text: "預測：送檢查", anchor: "middle" },
  { x: 1002, y: 66, text: "預測：安全", anchor: "middle" },
  { x: 1277, y: 66, text: "預測：送檢查", anchor: "middle" },
  { x: 138, y: 176, text: "實際一致", anchor: "end", tone: "ink", bold: true },
  { x: 138, y: 366, text: "實際有爭議", anchor: "end", tone: "ink", bold: true },
];

function ConfusionPage({ dark, live, area }: CustomSlideProps) {
  return (
    <Diagram
      dark={dark}
      live={live}
      area={area}
      nodes={CM_NODES}
      edges={[]}
      notes={CM_NOTES}
      label="混淆矩陣，5 次相加。字詞統計加邏輯迴歸：正確放過 11,050、誤報 845、漏掉 3,110、抓到 786。語意向量加邏輯迴歸：正確放過 11,185、誤報 710、漏掉 3,105、抓到 791。抓到的一樣多，語意向量誤報少 135 題，送去檢查的總數從 1,631 降到 1,501。"
    />
  );
}

// ── 9 為什麼 ────────────────────────────────────────────────

const NEUTRAL = [
  { m: "隨便挑", p: 46.5 },
  { m: "字詞統計挑", p: 48.2 },
  { m: "語意向量挑", p: 52.7 },
];

function WhyPage({ dark, live, area }: CustomSlideProps) {
  const rightW = 560;
  return (
    <div style={{ display: "flex", gap: DGAP.lg, height: area.h }}>
      <Chart
        dark={dark}
        live={live}
        heading="在「兩人都說中立」的題目裡，挑中爭議題的比例（%）"
        variant="bar"
        data={NEUTRAL}
        categoryKey="m"
        series={[{ key: "p", label: "挑中率", tone: "blue" }]}
        unit="%"
        width={area.w - rightW - DGAP.lg}
        height={area.h}
        style={{ flex: "none" }}
      />
      <Rows
        dark={dark}
        heading="模型學到的線索"
        items={[
          { icon: "alert", k: "否定詞", v: "not、never、don't" },
          { icon: "info", k: "模糊詞", v: "maybe、kind of、I guess" },
          { icon: "git-branch", k: "轉折與條件", v: "but、if、unless" },
          { icon: "file", k: "比較長的留言", v: "話越多，越容易各自解讀" },
        ]}
        style={{ width: rightW, flex: "none" }}
      />
    </div>
  );
}

// ── 10 結論 ─────────────────────────────────────────────────

const CONCL_NODES: DNode[] = [
  { id: "lookup", kind: "emph", type: "第一步", title: "先用查表", sub: ["不用訓練，就拿到", "最好方法的 85%"], x: 16, y: 225, w: 280, h: 170 },
  { id: "ask", kind: "step", type: "還想更好？", title: "要上模型的話", sub: ["該升級哪一塊？"], x: 380, y: 240, w: 290, h: 140 },
  { id: "clf", kind: "weak", type: "換更複雜的分類器", title: "+0.05", titleSize: 42, sub: ["5 次只贏 2 次，等於沒差"], x: 770, y: 30, w: 370, h: 170 },
  { id: "rep", kind: "gold", type: "換看文字的方式（語意向量）", title: "+2.45", titleSize: 42, sub: ["5 次全贏", "比查表多 3.2 個百分點"], x: 770, y: 400, w: 370, h: 190 },
  { id: "no", kind: "bad", type: "結論", title: "不建議", x: 1230, y: 55, w: 194, h: 120 },
  { id: "cost", kind: "guard", type: "代價", title: "2.3 GB", sub: ["編碼約 4 分鐘", "值不值得看需求"], x: 1230, y: 410, w: 194, h: 170 },
];

const CONCL_EDGES: DEdge[] = [
  { from: "lookup", to: "ask", pts: [[296, 310], [380, 310]] },
  { from: "ask", to: "clf", pts: [[670, 280], [720, 280], [720, 115], [770, 115]], tone: "muted" },
  { from: "ask", to: "rep", pts: [[670, 340], [720, 340], [720, 495], [770, 495]] },
  { from: "clf", to: "no", pts: [[1140, 115], [1230, 115]], tone: "forbid" },
  { from: "rep", to: "cost", pts: [[1140, 495], [1230, 495]], tone: "gold" },
];

function ConclusionPage({ dark, live, area }: CustomSlideProps) {
  return (
    <Diagram
      dark={dark}
      live={live}
      area={area}
      nodes={CONCL_NODES}
      edges={CONCL_EDGES}
      label="建議：先用查表，不用訓練就拿到最好方法的 85%。還想更好、要上模型的話：換更複雜的分類器只多 0.05、5 次贏 2 次，不建議；換看文字的方式（語意向量）多 2.45、5 次全贏，比查表多 3.2 個百分點，代價是 2.3 GB 模型、編碼約 4 分鐘。"
    />
  );
}

// ── 11 學到的事 ─────────────────────────────────────────────

const LESSON_ROWS: { k: string; found: string; foundSub: string; fix: string; fixSub: string }[] = [
  { k: "資料會偷給答案", found: "4–5 人標的題 85% 以上有爭議", foundSub: "有爭議才加派人手", fix: "只用恰好 3 人標的題", fixSub: "人數不當線索" },
  { k: "分數會失靈", found: "所有方法都是 20.1%", foundSub: "用全部測試題評分，分不出好壞", fix: "改在難題上比", fixSub: "前兩人一致的 3,153 題" },
  { k: "對照組要夠強", found: "對亂猜：看起來贏很多", foundSub: "9.5 → 21.8", fix: "補上查表當基準", fixSub: "18.5 → 21.8，重做 5 次逐次比" },
];

const LESSON_NODES: DNode[] = LESSON_ROWS.flatMap((r, i) => {
  const y = 15 + i * 205;
  return [
    { id: `k${i}`, kind: "step" as const, type: `學到的事 ${i + 1}`, title: r.k, x: 16, y, w: 300, h: 180 },
    { id: `f${i}`, kind: "bad" as const, type: "發現", title: r.found, sub: [r.foundSub], x: 400, y, w: 480, h: 180 },
    { id: `x${i}`, kind: "emph" as const, type: "怎麼處理", title: r.fix, sub: [r.fixSub], x: 970, y, w: 454, h: 180 },
  ];
});

const LESSON_EDGES: DEdge[] = LESSON_ROWS.flatMap((_, i) => {
  const y = 15 + i * 205 + 90;
  return [
    { from: `k${i}`, to: `f${i}`, pts: [[316, y], [400, y]] as [number, number][] },
    { from: `f${i}`, to: `x${i}`, pts: [[880, y], [970, y]] as [number, number][], label: "改成", at: [925, y - 12, "middle"] as [number, number, "middle"] },
  ];
});

function LessonsPage({ dark, live, area }: CustomSlideProps) {
  return (
    <Diagram
      dark={dark}
      live={live}
      area={area}
      nodes={LESSON_NODES}
      edges={LESSON_EDGES}
      label="學到的三件事：一，資料會偷給答案，4 到 5 人標的題 85% 以上有爭議，改成只用恰好 3 人標的題。二，分數會失靈，用全部測試題評分所有方法都是 20.1%，改在前兩人一致的 3,153 題難題上比。三，對照組要夠強，對亂猜看起來贏很多，補上查表當基準，重做 5 次逐次比。"
    />
  );
}

const deck: Deck = {
  slug: "30-presentation",
  title: "SplitSense 歧見預判",
  eyebrow: "機器學習實作 · 期末專題",
  generatedAt: "2026-12-07",
  source: "docs/30-presentation.mdx",
  slides: [
    {
      layout: "cover",
      nav: "封面",
      eyebrow: "機器學習實作 · 期末專題",
      title: "SplitSense 歧見預判",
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
      nav: "工具",
      num: "04",
      eyebrow: "模型訓練",
      title: "用到的工具：scikit-learn 為主，語意向量另外裝",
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
      nav: "錯誤分析",
      num: "05",
      eyebrow: "模型評估",
      title: "錯誤分析：同一群題目裡，語意向量挑得比較準",
      callout: {
        icon: "info",
        text: "所有模型都把名額押在「兩人都說中立」這群，因為它最常翻盤。差別在群內挑得準不準。",
      },
      render: WhyPage,
    },
    {
      layout: "custom",
      nav: "建議",
      num: "06",
      eyebrow: "結論",
      title: "建議",
      render: ConclusionPage,
    },
    {
      layout: "custom",
      nav: "學到的事",
      num: "06",
      eyebrow: "結論",
      title: "做這個專題學到的三件事",
      render: LessonsPage,
    },
    {
      layout: "closing",
      nav: "結語",
      title: "在這個任務上，升級「看文字的方式」比升級模型有用",
      items: [
        { n: "01", k: "能預測", v: "只看前兩人與文字，就能把抓到率從 9.5% 提到 21.8%" },
        { n: "02", k: "查表很強", v: "一張四列的表，就拿到最好方法的 85%" },
        { n: "03", k: "槓桿在輸入", v: "換成語意向量每次都贏，換更複雜的模型沒有幫助" },
      ],
      cta: "謝謝聆聽",
      ctaMeta: "Q&A",
    },
  ],
};

export default deck;
