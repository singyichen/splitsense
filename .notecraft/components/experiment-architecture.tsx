import { Lock } from "lucide-react";
import { NodeDiagram } from "./lib/node-diagram";
import type { DEdge, DNode, DNote } from "./lib/node-diagram";

// 整體架構：從兩份標註到複核排序。與 pipeline-container-view、scoring-flow-view 同一套視覺語言（lib/node-diagram）。
// 重點是第三份標註：同時是訓練的學習目標與評估的標準答案，但永遠不進特徵（紅色虛線打叉）。
// 點方框：相關箭頭亮起、其他淡掉，右側面板顯示說明，並帶著開場那則留言（ed8cext）走到這一步。
// 數字正本：研究規格第 6、8 章；例子的機率 0.146、第 1,824 名見 30-presentation.deck.tsx 訓練流程頁註解。

const NODES: DNode[] = [
  {
    id: "items",
    kind: "external",
    type: "資料",
    title: "31,603 題",
    sub: ["只留 3 人標的題", "文字去重後"],
    desc: "GoEmotions 裡恰好三人標的題，去掉重複文字後剩 31,603 題。開場那則留言就是其中一題。",
    x: 16,
    y: 40,
    w: 220,
    h: 130,
  },
  {
    id: "split",
    kind: "step",
    type: "步驟 1",
    title: "按題目切分",
    sub: ["訓練／驗證／測試", "70／15／15%・隨機分層"],
    desc: "以題目為單位隨機切分，並按「有沒有歧見」分層，讓三份的歧見比例一樣；同一題的三份標註一定在同一邊。開場那則留言分到測試集，訓練時完全看不到它。",
    x: 290,
    y: 40,
    w: 220,
    h: 130,
  },
  {
    id: "reveal",
    kind: "step",
    type: "步驟 2",
    title: "露 2 藏 1",
    sub: ["隨機挑兩份露出", "換 5 組重做"],
    desc: "每題隨機露出兩份標註、藏起第三份，換 5 組隨機重做。開場那則：露出 positive、positive，藏起 neutral。",
    x: 560,
    y: 40,
    w: 220,
    h: 130,
  },
  {
    id: "feat",
    kind: "emph",
    type: "特徵（模型看得到）",
    title: "留言＋前兩人答案",
    sub: ["TF-IDF 或 BGE-M3", "→ 8 個特徵"],
    desc: "模型的輸入只有留言和露出的兩份標註。留言轉成 TF-IDF 或 BGE-M3 語意向量，再接上前兩人答案的 8 個特徵。",
    x: 840,
    y: 40,
    w: 240,
    h: 130,
  },
  {
    id: "model",
    kind: "emph",
    type: "步驟 3",
    title: "五種方法排序",
    sub: ["隨便排・查表・三個模型", "輸出「有歧見」的機率"],
    desc: "隨便排、查表、TF-IDF＋邏輯迴歸、TF-IDF＋梯度提升樹、BGE-M3＋邏輯迴歸。要訓練的三個，在訓練集用答案學。開場那則：BGE-M3 給它 0.146。",
    x: 1150,
    y: 40,
    w: 274,
    h: 130,
  },
  {
    id: "answer",
    kind: "gold",
    icon: Lock,
    type: "答案（第 3 份算出）",
    title: "有沒有歧見",
    sub: ["三份不一致＝有歧見", "不進特徵"],
    desc: "藏起的第三份只用來算答案：三份不一致就是「有歧見」。訓練題用它當學習目標，測試題用它對答案，但它永遠不是模型的輸入。開場那則：positive、positive、neutral → 有歧見。",
    x: 560,
    y: 300,
    w: 230,
    h: 130,
  },
  {
    id: "top",
    kind: "step",
    type: "步驟 4",
    title: "取前 10%",
    sub: ["測試集前兩人一致的 3,153 題", "→ 排名前 315 題"],
    desc: "前兩人已經不同的 1,588 題直接送複核，不用模型。剩下看起來一致的 3,153 題依機率排序，人力只複核前 315 題。開場那則排第 1,824 名，沒進前 315。",
    x: 1150,
    y: 300,
    w: 274,
    h: 130,
  },
  {
    id: "recall",
    kind: "gold",
    type: "步驟 5",
    title: "Recall@10%",
    sub: ["前 315 題抓到 774 題歧見的幾成"],
    desc: "前 315 題抓到的歧見，除以 3,153 題裡的全部 774 題歧見。隨便挑約 10%，第 1 組理論上限 315／774＝40.7%（5 組平均約 40.5%），最好的 BGE-M3 五次平均 21.8%。開場那則有歧見卻沒排進前 10%，算一次「漏掉」。",
    x: 1150,
    y: 470,
    w: 274,
    h: 110,
  },
];

const EDGES: DEdge[] = [
  { from: "items", to: "split", pts: [[236, 105], [290, 105]], full: "31,603 題交給切分" },
  { from: "split", to: "reveal", pts: [[510, 105], [560, 105]], full: "每一題各自露 2 藏 1" },
  { from: "reveal", to: "feat", pts: [[780, 105], [840, 105]], label: "露出", at: [810, 92, "middle"], full: "只把露出的兩份和留言交給特徵" },
  { from: "feat", to: "model", pts: [[1080, 105], [1150, 105]], label: "輸入", at: [1115, 92, "middle"], full: "特徵是模型唯一的輸入" },
  { from: "reveal", to: "answer", pts: [[670, 170], [670, 300]], label: "藏起第 3 份", at: [682, 240, "start"], tone: "gold", full: "藏起的第三份用來算答案" },
  {
    from: "answer",
    to: "feat",
    pts: [[790, 330], [960, 330], [960, 170]],
    label: "✕ 不能當特徵",
    at: [950, 252, "end"],
    tone: "forbid",
    dashed: true,
    full: "第三份不能進特徵，否則等於偷看答案",
  },
  {
    from: "answer",
    to: "model",
    pts: [[790, 390], [1060, 390], [1060, 230], [1230, 230], [1230, 170]],
    label: "訓練的學習目標（訓練集）",
    at: [925, 378, "middle"],
    tone: "gold",
    full: "訓練題的答案，讓模型學「什麼樣的題會有歧見」",
  },
  { from: "model", to: "top", pts: [[1287, 170], [1287, 300]], label: "依機率排序", at: [1299, 248, "start"], full: "依機率排序，取前 10%" },
  { from: "top", to: "recall", pts: [[1287, 430], [1287, 470]], full: "前 315 題拿去評分" },
  {
    from: "answer",
    to: "recall",
    pts: [[675, 430], [675, 530], [1150, 530]],
    label: "評估的標準答案（測試集）",
    at: [910, 518, "middle"],
    tone: "gold",
    full: "測試題的答案，用來算抓到幾成",
  },
];

// 預設（沒點選）時就看得到的兩行重點；放在左下空白處，PPTX 截圖也會帶到
const NOTES: DNote[] = [
  { x: 16, y: 330, text: "模型輸入：留言＋前兩人答案", tone: "navy", bold: true, size: 20 },
  { x: 16, y: 362, text: "答案：第 3 份算出，訓練與評估都用", tone: "gold", bold: true, size: 20 },
  { x: 16, y: 420, text: "開場例子", tone: "ink", bold: true, size: 18 },
  { x: 16, y: 450, text: "前兩人 positive、positive", tone: "muted", size: 18 },
  { x: 16, y: 478, text: "第三人 neutral → 答案「有歧見」", tone: "muted", size: 18 },
];

export default function ExperimentArchitecture({ panel = true }: { panel?: boolean }) {
  return (
    <NodeDiagram
      nodes={NODES}
      edges={EDGES}
      notes={NOTES}
      height={600}
      panel={panel}
      label="整體架構：31,603 題按題目切分，每題露出兩份、藏起第三份。留言和露出的兩份（前兩人答案）是特徵，交給五種方法排序；第三份只用來算答案，作為訓練的學習目標與評估的標準答案，不能當特徵。在前兩人一致的 3,153 題裡取前 10% 共 315 題，用 Recall@10% 評估。"
    />
  );
}
