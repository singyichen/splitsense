// 期末簡報 deck（content-present v0.3）。來源：docs/30-presentation.mdx。
// 對象是老師與同學：一頁一個重點、白話用詞、術語第一次出現時附中文說明。
// 數字一律取自研究規格第 8 章；逐 seed 配對差取自 artifacts/models/per_seed_r10_hard.csv。
// 講稿在 slides/30-presentation.講稿.md，匯出時會寫進 PPTX 的備忘稿。
// 匯出 PDF／PPTX：uv run --no-project --with playwright --with python-pptx python scripts/export_deck.py

import { useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { CustomSlideProps, Deck } from "@/lib/decks";
import { DGAP, DS } from "@/components/deck/scale";
import { dkt } from "@/components/deck/theme";
import { Chart, Kpi, Rows } from "@/components/deck/blocks";
import { Lock, Users } from "lucide-react";
import { NodeDiagram } from "@notes/components/lib/node-diagram";
import type { DBoundary, DEdge, DNode } from "@notes/components/lib/node-diagram";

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
}: Pick<CustomSlideProps, "dark" | "live" | "area"> & {
  label: string;
  nodes: DNode[];
  edges: DEdge[];
  boundaries?: DBoundary[];
}) {
  return (
    <Fit w={area.w} h={area.h} live={live} dark={dark} label={label.slice(0, 12)} base={1440} maxScale={2}>
      <NodeDiagram nodes={nodes} edges={edges} boundaries={boundaries} label={label} panel={false} />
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

// ── 3 做法與評分 ────────────────────────────────────────────

const TASK_NODES: DNode[] = [
  { id: "in", kind: "external", type: "輸入", title: "留言 ＋ 前兩人", sub: ["第三人的答案藏起來"], x: 16, y: 50, w: 300, h: 140 },
  { id: "model", kind: "emph", type: "模型", title: "算出爭議機率", sub: ["一個二元分類問題"], x: 396, y: 50, w: 300, h: 140 },
  { id: "rank", kind: "step", type: "排序", title: "機率高的排前面", sub: ["當作人工檢查的順序"], x: 776, y: 50, w: 300, h: 140 },
  { id: "top", kind: "gold", icon: Users, type: "檢查", title: "只看前 10%", sub: ["人力只夠看這些"], x: 1124, y: 50, w: 300, h: 140 },
  { id: "def", kind: "emph", type: "怎麼算分數", title: "抓到率（Recall@10%）", sub: ["只看前 10% 時，抓到全部", "爭議題的幾成。越高越好"], x: 16, y: 320, w: 440, h: 190 },
  { id: "eg", kind: "guard", type: "舉例", title: "100 題，25 題有爭議", sub: ["檢查排名前 10 題，", "其中 5 題有爭議"], x: 530, y: 320, w: 410, h: 190 },
  { id: "res", kind: "step", type: "抓到率", title: "5／25 ＝ 20%", titleSize: 36, sub: ["隨便挑大約 10%：", "看 10% 只抓到 10%"], x: 1014, y: 320, w: 410, h: 190 },
];

const TASK_EDGES: DEdge[] = [
  { from: "in", to: "model", pts: [[316, 120], [396, 120]] },
  { from: "model", to: "rank", pts: [[696, 120], [776, 120]], label: "機率", at: [736, 108, "middle"] },
  { from: "rank", to: "top", pts: [[1076, 120], [1124, 120]] },
  { from: "top", to: "eg", pts: [[1274, 190], [1274, 255], [735, 255], [735, 320]], label: "用這 10% 算分數", at: [1005, 245, "middle"], tone: "gold" },
  { from: "def", to: "eg", pts: [[456, 415], [530, 415]] },
  { from: "eg", to: "res", pts: [[940, 415], [1014, 415]] },
];

function TaskPage({ dark, live, area }: CustomSlideProps) {
  return (
    <Diagram
      dark={dark}
      live={live}
      area={area}
      nodes={TASK_NODES}
      edges={TASK_EDGES}
      label="做法：輸入留言和前兩人的答案，模型算出爭議機率，由高到低排序，人力只夠檢查前 10%。分數是抓到率：只看前 10% 時抓到全部爭議題的幾成。例如 100 題有 25 題有爭議，前 10 題抓到 5 題，抓到率 20%；隨便挑大約 10%。"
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

// ── 5 資料 ──────────────────────────────────────────────────
// 標註數分組的分歧率取自 Dataset Card 3.3；31,603 與 49.8% 取自 3.4（去重後）。

const DATA_NODES: DNode[] = [
  { id: "hf", kind: "external", type: "Google 公開・Apache-2.0", title: "GoEmotions", sub: ["Reddit 留言・情緒 4 類", "保留每人各自的答案"], x: 16, y: 230, w: 270, h: 160 },
  { id: "gate", kind: "step", type: "依標註人數分", title: "幾個人標？", sub: ["1 到 5 人不等"], x: 360, y: 240, w: 240, h: 140 },
  { id: "few", kind: "weak", type: "1–2 人・排除", title: "湊不出第三人", sub: ["沒有答案可以猜"], x: 680, y: 20, w: 330, h: 140 },
  { id: "three", kind: "emph", type: "恰好 3 人・保留", title: "31,603 題", sub: ["去重後，49.8% 有爭議"], x: 680, y: 240, w: 330, h: 140 },
  { id: "many", kind: "bad", type: "4–5 人・排除", title: "85% 以上有爭議", sub: ["有爭議才加派人手，", "人數本身就洩漏答案"], x: 680, y: 440, w: 330, h: 160 },
  { id: "split", kind: "step", type: "以題目為單位切", title: "70／15／15", sub: ["訓練、驗證、測試", "同一題不跨兩邊"], x: 1100, y: 225, w: 324, h: 170 },
];

const DATA_EDGES: DEdge[] = [
  { from: "hf", to: "gate", pts: [[286, 310], [360, 310]] },
  { from: "gate", to: "few", pts: [[600, 280], [640, 280], [640, 90], [680, 90]], tone: "muted" },
  { from: "gate", to: "three", pts: [[600, 310], [680, 310]] },
  { from: "gate", to: "many", pts: [[600, 340], [640, 340], [640, 520], [680, 520]], tone: "muted" },
  { from: "three", to: "split", pts: [[1010, 310], [1100, 310]], label: "只用這些", at: [1055, 298, "middle"] },
  { from: "many", to: "split", pts: [[1010, 520], [1262, 520], [1262, 395]], label: "✕ 不混入", at: [1272, 470, "start"], tone: "forbid" },
];

function DataPage({ dark, live, area }: CustomSlideProps) {
  return (
    <Diagram
      dark={dark}
      live={live}
      area={area}
      nodes={DATA_NODES}
      edges={DATA_EDGES}
      label="資料：GoEmotions 是 Google 公開的 Reddit 留言情緒標註，保留每人各自的答案。依標註人數分：1 到 2 人的湊不出第三人，排除；4 到 5 人的 85% 以上有爭議，因為有爭議才加派人手，人數本身會洩漏答案，排除；只用恰好 3 人標的 31,603 題，49.8% 有爭議，再以題目為單位切成 70／15／15。"
    />
  );
}

// ── 6 方法 ──────────────────────────────────────────────────
// 查表的四列分歧率取自研究規格 8.4（同意標籤先驗）。

const METHOD_NODES: DNode[] = [
  { id: "in", kind: "external", type: "輸入", title: "留言 ＋ 前兩人", x: 16, y: 250, w: 230, h: 120 },
  { id: "m1", kind: "weak", type: "方法 1・基準", title: "隨便排", sub: ["什麼都不看"], x: 320, y: 30, w: 290, h: 120 },
  { id: "m2", kind: "gold", type: "方法 2・不用訓練", title: "查表", sub: ["只看前兩人同意哪個標籤", "中立 43.8%・模糊 34.7%", "負面 22.0%・正面 12.1%"], x: 320, y: 200, w: 290, h: 220 },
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
      label="五種方法：1 隨便排當基準；2 查表，不用訓練，只看前兩人同意哪個標籤，兩人都說中立的 43.8% 有爭議、模糊 34.7%、負面 22.0%、正面 12.1%；3 加上留言文字，字詞統計加邏輯迴歸；從 3 出發，4 換更複雜的分類器梯度提升樹，5 換看文字的方式用語意向量。調參都用 GridSearchCV。"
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
  generatedAt: "2026-12-06",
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
        { n: "01", title: "問題", sub: "標註會有爭議，但發現得太晚" },
        { n: "02", title: "資料與做法", sub: "3 萬則留言、五種方法" },
        { n: "03", title: "技術實作", sub: "架構、流程、工具" },
        { n: "04", title: "結果", sub: "語意向量最好，查表也很強" },
        { n: "05", title: "結論", sub: "升級看文字的方式" },
      ],
    },
    {
      layout: "custom",
      nav: "問題",
      num: "01",
      eyebrow: "問題",
      title: "只看前兩人，猜第三人會不會給不同答案",
      render: ProblemPage,
    },
    {
      layout: "custom",
      nav: "做法與評分",
      num: "01",
      eyebrow: "問題",
      title: "這是排序問題：把最可能有爭議的排前面",
      render: TaskPage,
    },
    {
      layout: "custom",
      nav: "真正的難題",
      num: "01",
      eyebrow: "問題",
      title: "前兩人已經吵了的直接送；難的是看起來一致的",
      titleNote: "後面的分數都在這 3,153 題上算",
      render: RoutingPage,
    },
    {
      layout: "custom",
      nav: "資料",
      num: "02",
      eyebrow: "資料與做法",
      title: "資料：3 萬則 Reddit 留言，每則 3 人標註",
      render: DataPage,
    },
    {
      layout: "custom",
      nav: "方法",
      num: "02",
      eyebrow: "資料與做法",
      title: "五種方法，從不用訓練的查表到語意模型",
      render: MethodPage,
    },
    {
      layout: "custom",
      nav: "專案架構",
      num: "03",
      eyebrow: "技術實作",
      title: "整體架構：資料從左到右走一遍",
      titleNote: "第三人的答案全程鎖起來",
      render: ArchPage,
    },
    {
      layout: "custom",
      nav: "模型流程",
      num: "03",
      eyebrow: "技術實作",
      title: "一則留言怎麼變成一個分數",
      render: FlowPage,
    },
    {
      layout: "custom",
      nav: "工具",
      num: "03",
      eyebrow: "技術實作",
      title: "用到的工具：scikit-learn 為主，語意向量另外裝",
      render: StackPage,
    },
    {
      layout: "custom",
      nav: "結果",
      num: "04",
      eyebrow: "結果",
      title: "語意向量最好，但查表已經拿到大部分",
      render: ResultsPage,
      callout: {
        icon: "lightbulb",
        text: "隨便排只抓到 9.5%；一張查表就翻倍到 18.5%。字詞統計只多 0.8，語意向量多 3.2。",
      },
    },
    {
      layout: "custom",
      nav: "重做 5 次",
      num: "04",
      eyebrow: "結果",
      title: "重做 5 次：語意向量每次都贏，複雜模型時好時壞",
      titleNote: "每次隨機換一組「前兩人」",
      render: PairedPage,
    },
    {
      layout: "custom",
      nav: "為什麼",
      num: "04",
      eyebrow: "結果",
      title: "贏在哪：同一群題目裡，語意向量挑得比較準",
      render: WhyPage,
      callout: {
        icon: "info",
        text: "所有模型都把名額押在「兩人都說中立」這群，因為它最常翻盤。差別在群內挑得準不準。",
      },
    },
    {
      layout: "custom",
      nav: "結論",
      num: "05",
      eyebrow: "結論",
      title: "建議",
      render: ConclusionPage,
    },
    {
      layout: "custom",
      nav: "學到的事",
      num: "05",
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
