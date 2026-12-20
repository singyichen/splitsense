import { Lock } from "lucide-react";
import { NodeDiagram } from "./lib/node-diagram";
import type { DEdge, DNode } from "./lib/node-diagram";

// 專案架構的容器圖（仿 C4 第二層）：資料從左到右走一遍，第三人的答案全程鎖起來。
// 點任一方框：相關的箭頭亮起、其他淡掉，右側面板顯示說明。
// 正本：模組與腳本對 scripts/、src/splitsense/；數字對 docs/40-tech-stack.mdx 與研究規格第 6、8 章。

// ---------- 資料 ----------
const NODES: DNode[] = [
  {
    id: "hf",
    kind: "external",
    type: "外部資料・Hugging Face",
    title: "GoEmotions",
    sub: ["Reddit 留言", "每人各自的標註"],
    desc: "上游是 TID-8 的 goemotions-atr，保留每位標註者各自的答案；多數資料集只給投票後的結果。上游的 train／test 切分不沿用：test 有 96.0% 也出現在 train。",
    x: 16,
    y: 70,
    w: 220,
    h: 130,
  },
  {
    id: "data",
    kind: "step",
    type: "data.py",
    title: "取得資料",
    sub: ["只留 3 人標的題", "去重 → 31,603 題"],
    desc: "只留恰好 3 份標註的題目。標註數本身會洩漏答案（4 份的題 88.1%、5 份的題 85.5% 有分歧，因為有爭議才加派人手），所以不混入、也不當特徵。文字去重後剩 31,603 題。",
    x: 300,
    y: 70,
    w: 250,
    h: 130,
  },
  {
    id: "proto",
    kind: "step",
    type: "build_dataset.py",
    title: "切分、藏答案",
    sub: ["以題目切 70／15／15", "露 2 份，重做 5 次"],
    desc: "split.py 以題目為單位切訓練、驗證、測試，同一題不會同時在兩邊。reveal.py 每題隨機露出 2 份標註、藏起第 3 份，換 5 組 seed 重做，降低「剛好挑到哪兩人」的運氣成分。",
    x: 600,
    y: 70,
    w: 250,
    h: 130,
  },
  {
    id: "feat",
    kind: "step",
    type: "features.py",
    title: "留言變數字",
    sub: ["TF-IDF 或 語意向量", "＋ 前兩人答案"],
    desc: "文字表示二選一：TF-IDF 31,443 維，或 BGE-M3 語意向量 1,024 維經 PCA 壓成 64 維。再接上前兩人答案的 8 個特徵（同意了哪個標籤等），TF-IDF 路徑總輸入 31,451 維。只用露出的 2 份，不碰第三份。",
    x: 900,
    y: 70,
    w: 230,
    h: 130,
  },
  {
    id: "model",
    kind: "emph",
    type: "run_models.py",
    title: "五種方法",
    sub: ["邏輯迴歸 等", "GridSearchCV 調參"],
    desc: "隨機、查表、TF-IDF＋邏輯迴歸、TF-IDF＋梯度提升樹、BGE-M3＋邏輯迴歸。調參用 GridSearchCV，交叉驗證以題目分組（GroupKFold），同一題的 5 次重做不會跨在訓練和驗證兩邊。",
    x: 1180,
    y: 70,
    w: 240,
    h: 130,
      },
  {
    id: "hidden",
    kind: "gold",
    icon: Lock,
    type: "藏起來的",
    title: "第三人的答案",
    sub: ["只當正確答案"],
    desc: "第三人的答案決定這題有沒有爭議，是模型要猜的目標。它只能當正確答案（訓練的標籤、評分的對照），不能出現在特徵、統計或任何輸入裡。",
    x: 600,
    y: 290,
    w: 250,
    h: 110,
  },
  {
    id: "score",
    kind: "step",
    type: "metrics.py",
    title: "評分",
    sub: ["抓到率 R@10%", "在難題上比"],
    desc: "Recall@10%：只檢查排名前 10% 時，抓到全部爭議題的幾成。主要在難題（前兩人一致的 3,153 題）上比，5 個 seed 逐一配對比較。",
    x: 1180,
    y: 290,
    w: 240,
    h: 120,
  },
  {
    id: "err",
    kind: "step",
    type: "error_analysis.py",
    title: "錯誤分析",
    sub: ["押注在哪群", "群內挑得準不準"],
    desc: "看模型把檢查名額押在哪一群、群內挑得準不準。兩個模型都押在「兩人都說中立」這群；群內精確率語意向量 52.7%、TF-IDF 48.2%、隨便挑 46.5%。",
    x: 1180,
    y: 470,
    w: 240,
    h: 120,
  },
  {
    id: "bge",
    kind: "store",
    type: "本機模型・2.3 GB",
    title: "BGE-M3",
    sub: ["在筆電上算", "不送外部服務"],
    desc: "BAAI/bge-m3，釘住 revision。在筆電的 Apple 晶片上算 3 萬則留言約 248 秒，向量快取在 artifacts/embeddings/（不進版控）。",
    x: 900,
    y: 470,
    w: 230,
    h: 120,
  },
  {
    id: "test",
    kind: "guard",
    type: "tests/・pytest",
    title: "91 項測試",
    sub: ["檢查答案沒被偷看", "檢查可以重現"],
    desc: "自動檢查：同一題不跨切分、第三份標註沒進特徵、同一個 seed 重跑結果一模一樣。",
    x: 300,
    y: 470,
    w: 250,
    h: 120,
  },
];

const EDGES: DEdge[] = [
  { from: "hf", to: "data", pts: [[236, 135], [300, 135]], label: "下載", at: [268, 122, "middle"], full: "下載 GoEmotions 的逐人標註" },
  { from: "data", to: "proto", pts: [[550, 135], [600, 135]], full: "31,603 題交給切分" },
  { from: "proto", to: "feat", pts: [[850, 135], [900, 135]], full: "只把露出的 2 份與留言交給特徵" },
  { from: "feat", to: "model", pts: [[1130, 135], [1180, 135]], full: "特徵矩陣交給模型" },
  { from: "proto", to: "hidden", pts: [[725, 200], [725, 290]], label: "第三份", at: [735, 252, "start"], tone: "gold", full: "藏起第三份標註" },
  {
    from: "hidden",
    to: "feat",
    pts: [[850, 315], [990, 315], [990, 200]],
    label: "✕ 不能當特徵",
    at: [1000, 262, "start"],
    tone: "forbid",
    full: "禁止：第三份不能進特徵，否則等於偷看答案",
  },
  {
    from: "hidden",
    to: "score",
    pts: [[850, 370], [1180, 370]],
    label: "評分時才對答案",
    at: [1015, 395, "middle"],
    tone: "gold",
    full: "只在算標籤與評分時拿出來對答案",
  },
  { from: "model", to: "score", pts: [[1300, 200], [1300, 290]], label: "排序", at: [1310, 252, "start"], full: "依機率排序後評分" },
  { from: "score", to: "err", pts: [[1300, 410], [1300, 470]], full: "分數拆開看錯在哪" },
  { from: "bge", to: "feat", pts: [[1080, 470], [1080, 200]], label: "語意向量", at: [1090, 445, "start"], tone: "muted", full: "提供 1,024 維語意向量" },
  {
    from: "test",
    to: "hidden",
    pts: [[550, 530], [700, 530], [700, 400]],
    label: "自動檢查",
    at: [710, 455, "start"],
    tone: "muted",
    dashed: true,
    full: "檢查第三份沒有漏進特徵",
  },
];
// ---------- 資料結束 ----------

export default function PipelineContainerView({ panel = true }: { panel?: boolean }) {
  return (
    <NodeDiagram
      nodes={NODES}
      edges={EDGES}
  boundaries={[{ x: 270, y: 14, w: 1164, h: 600, label: "SplitSense 管線（全部在自己的筆電上跑）" }]}
      panel={panel}
      label="專案架構：從 Hugging Face 下載 GoEmotions，經取得資料、切分與藏答案、把留言變數字、五種方法排序，再評分與錯誤分析。第三人的答案藏起來，只在評分時當正確答案，不能當特徵。語意向量由本機的 BGE-M3 模型算，91 項測試自動檢查答案沒被偷看。"
    />
  );
}
