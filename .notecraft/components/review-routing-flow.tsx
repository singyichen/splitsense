import { NodeDiagram } from "./lib/node-diagram";
import type { DEdge, DNode } from "./lib/node-diagram";

// 複核分流：為什麼「難題組」才是正確的評估範圍。與 experiment-architecture、pipeline-container-view
// 同一套視覺語言（lib/node-diagram）。橫向排版，好放進簡報的評估頁。
// 金色＝不需要模型（前兩人已不一致，必然有歧見）；藍色＝模型負責（看起來一致的那批）。
// 點方框：相關箭頭亮起、其他淡掉；panel 開著時右側顯示說明。
// 題數為 reveal seed 0：測試集 4,741 題 → 不一致 1,588（33.5%）／一致 3,153（66.5%，其中 24.7% 有歧見）→ 前 10%＝315 題。

const NODES: DNode[] = [
  {
    id: "in",
    kind: "external",
    type: "測試集",
    title: "標註陸續進來",
    sub: ["4,741 題", "每題已有前兩人的答案"],
    desc: "測試集 4,741 題。每題已經有前兩人的標註，第三份還沒到（實驗裡是藏起來）。",
    x: 16,
    y: 115,
    w: 240,
    h: 120,
  },
  {
    id: "gate",
    kind: "step",
    type: "決策",
    title: "前兩人一致嗎？",
    sub: ["只看前兩人答案"],
    desc: "只看前兩人的答案（露出的兩份標註），就能把題目分成兩批，不需要任何模型。",
    x: 320,
    y: 130,
    w: 220,
    h: 90,
  },
  {
    id: "no",
    kind: "gold",
    type: "不需要模型",
    title: "直接送複核",
    sub: ["1,588 題（33.5%）", "100% 有歧見"],
    desc: "前兩人已經不一致，這題必然有歧見——這是定義，不需要模型判斷，直接送複核。把它們算進評估，所有方法都一樣好，分數會飽和、分不出高下。",
    x: 620,
    y: 10,
    w: 300,
    h: 120,
  },
  {
    id: "model",
    kind: "emph",
    type: "模型負責",
    title: "模型排序",
    sub: ["3,153 題（66.5%）", "其中 24.7% 有歧見"],
    desc: "前兩人看起來一致，但約四分之一第三人其實不同。這批才是要解的難題，模型依「有歧見」的機率排序。",
    x: 620,
    y: 220,
    w: 300,
    h: 120,
  },
  {
    id: "topk",
    kind: "step",
    type: "人力只看",
    title: "取前 10%",
    sub: ["315 題"],
    desc: "人力只夠複核前 10%，也就是 315 題。Recall@10% 就是這 315 題抓到的歧見，佔這批全部 774 題歧見的比例。",
    x: 990,
    y: 220,
    w: 200,
    h: 120,
  },
  {
    id: "review",
    kind: "store",
    type: "終點",
    title: "人工複核佇列",
    sub: ["兩條路匯合"],
    desc: "直接送的 1,588 題，加上模型挑出的 315 題，一起進人工複核。",
    x: 1250,
    y: 115,
    w: 174,
    h: 120,
  },
];

const EDGES: DEdge[] = [
  { from: "in", to: "gate", pts: [[256, 175], [320, 175]], full: "每題先看前兩人是否一致" },
  {
    from: "gate",
    to: "no",
    pts: [[540, 160], [580, 160], [580, 70], [620, 70]],
    label: "否・33.5%",
    at: [572, 110, "end"],
    tone: "gold",
    full: "不一致：必然有歧見，直接送",
  },
  {
    from: "gate",
    to: "model",
    pts: [[540, 190], [580, 190], [580, 280], [620, 280]],
    label: "是・66.5%",
    at: [572, 250, "end"],
    full: "一致：交給模型排序",
  },
  { from: "model", to: "topk", pts: [[920, 280], [990, 280]], label: "排序", at: [955, 268, "middle"], full: "依機率由高到低排序" },
  { from: "topk", to: "review", pts: [[1190, 280], [1220, 280], [1220, 200], [1250, 200]], full: "前 315 題送複核" },
  { from: "no", to: "review", pts: [[920, 70], [1220, 70], [1220, 150], [1250, 150]], tone: "gold", full: "1,588 題直接送複核" },
];

export default function ReviewRoutingFlow({ panel = true }: { panel?: boolean }) {
  return (
    <NodeDiagram
      nodes={NODES}
      edges={EDGES}
      height={350}
      panel={panel}
      label="複核分流：測試集 4,741 題先看前兩人是否一致。不一致的 1,588 題（33.5%）必然有歧見，不需要模型、直接送複核；一致的 3,153 題（66.5%）其中 24.7% 有歧見，交給模型排序、取前 10% 共 315 題。兩條路匯入人工複核佇列。"
    />
  );
}
