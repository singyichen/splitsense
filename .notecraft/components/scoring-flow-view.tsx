import { Users } from "lucide-react";
import { NodeDiagram } from "./lib/node-diagram";
import type { DEdge, DNode } from "./lib/node-diagram";

// 一則留言怎麼變成一個分數：文字表示二選一，接上前兩人答案，邏輯迴歸輸出機率，排序取前 10%。
// 點任一方框：相關的箭頭亮起、其他淡掉，右側面板顯示說明。
// 正本：維度與列數對 docs/40-tech-stack.mdx；配對差對研究規格第 8 章。

// ---------- 資料 ----------
const NODES: DNode[] = [
  {
    id: "text",
    kind: "external",
    type: "輸入",
    title: "一則留言",
    sub: ["英文 Reddit 留言"],
    desc: "一則 GoEmotions 的英文 Reddit 留言。文件與投影片不放真實留言內容。",
    x: 16,
    y: 60,
    w: 220,
    h: 110,
  },
  {
    id: "two",
    kind: "external",
    type: "輸入",
    title: "前兩人的答案",
    sub: ["例：中立、中立"],
    desc: "露出的 2 份標註，例如兩人都說「中立」。轉成 8 個特徵：兩人是否一致、熵、票差，以及四個標籤各被選了幾次。第三人的答案不在這裡。",
    x: 16,
    y: 360,
    w: 220,
    h: 110,
  },
  {
    id: "tfidf",
    kind: "step",
    type: "字詞統計・TF-IDF",
    title: "31,443 維",
    sub: ["每個字或兩字詞一欄"],
    desc: "TfidfVectorizer 取單字與兩字詞，共 31,443 欄，大部分是 0；再接上 8 個前兩人答案特徵，總輸入 31,451 維。只知道出現哪些字，不知道整句話的意思。",
    x: 320,
    y: 60,
    w: 270,
    h: 120,
  },
  {
    id: "bge",
    kind: "step",
    type: "語意向量・BGE-M3",
    title: "1,024 維",
    sub: ["整句話的意思"],
    desc: "預訓練模型把整句話轉成 1,024 個數字，意思相近的句子向量也相近。在本機算一次、快取起來，不送外部服務。",
    x: 320,
    y: 230,
    w: 270,
    h: 120,
  },
  {
    id: "pca",
    kind: "step",
    type: "降維・PCA",
    title: "64 維",
    sub: ["交叉驗證選出"],
    desc: "把 1,024 維壓成 64 維。64 是交叉驗證在 64、128、256 三個選項裡選出來的。",
    x: 650,
    y: 230,
    w: 200,
    h: 120,
  },
  {
    id: "lr",
    kind: "emph",
    type: "分類器",
    title: "邏輯迴歸",
    sub: ["輸出：會有爭議的機率"],
    desc: "輸出 0 到 1 的機率。同樣用 TF-IDF，把邏輯迴歸換成梯度提升樹只多 +0.05（5 次贏 2 次）；把 TF-IDF 換成語意向量多 +2.45（5 次全贏）。",
    x: 920,
    y: 200,
    w: 240,
    h: 130,
      },
  {
    id: "rank",
    kind: "step",
    type: "排序",
    title: "機率高的排前面",
    sub: ["例：0.73 排第 12 名"],
    desc: "所有題目依機率由高到低排，排名就是人工檢查的順序。",
    x: 1210,
    y: 60,
    w: 214,
    h: 120,
  },
  {
    id: "review",
    kind: "gold",
    icon: Users,
    type: "人工檢查",
    title: "前 10%",
    sub: ["人力只夠看這些"],
    desc: "假設人力只夠看前 10%：測試集的難題 3,153 題裡就是 315 題。抓到率（Recall@10%）算的就是這 315 題抓到了全部爭議題的幾成。",
    x: 1210,
    y: 360,
    w: 214,
    h: 120,
  },
  {
    id: "cv",
    kind: "guard",
    type: "調參・GridSearchCV ＋ GroupKFold",
    title: "以「題目」分組交叉驗證",
    sub: ["73,596 列 = 2 萬多題 × 5 次重做", "同一題不會同時在訓練和驗證"],
    desc: "訓練資料是 2 萬多題 × 5 次重做疊在一起，同一題會出現 5 次。交叉驗證若不分組，同一題會同時出現在訓練和驗證，分數會虛高；GroupKFold 依題目分組避免這件事。",
    x: 320,
    y: 470,
    w: 600,
    h: 130,
  },
];

const EDGES: DEdge[] = [
  { from: "text", to: "tfidf", pts: [[236, 100], [320, 100]], full: "算每個字出現的權重" },
  { from: "text", to: "bge", pts: [[236, 130], [278, 130], [278, 290], [320, 290]], full: "整句話送進語意模型" },
  { from: "bge", to: "pca", pts: [[590, 290], [650, 290]], full: "1,024 維交給 PCA" },
  {
    from: "tfidf",
    to: "lr",
    pts: [[590, 120], [885, 120], [885, 230], [920, 230]],
    label: "二選一",
    at: [740, 108, "middle"],
    tone: "muted",
    full: "TF-IDF 與語意向量二選一，比較哪個好",
  },
  { from: "pca", to: "lr", pts: [[850, 290], [920, 290]], full: "64 維語意向量" },
  {
    from: "two",
    to: "lr",
    pts: [[236, 415], [885, 415], [885, 310], [920, 310]],
    label: "＋ 前兩人答案的 8 個特徵",
    at: [560, 403, "middle"],
    full: "接在文字特徵後面",
  },
  {
    from: "lr",
    to: "rank",
    pts: [[1160, 230], [1185, 230], [1185, 120], [1210, 120]],
    label: "機率",
    at: [1185, 165, "middle"],
    full: "每題一個「會有爭議」的機率",
  },
  {
    from: "rank",
    to: "review",
    pts: [[1317, 180], [1317, 360]],
    label: "取前 10%",
    at: [1327, 275, "start"],
    tone: "gold",
    full: "從最上面開始看，看到人力用完為止",
  },
  {
    from: "cv",
    to: "lr",
    pts: [[920, 535], [1040, 535], [1040, 330]],
    label: "選參數",
    at: [1050, 440, "start"],
    tone: "muted",
    dashed: true,
    full: "選出正則化強度等參數",
  },
];
// ---------- 資料結束 ----------

export default function ScoringFlowView({ panel = true }: { panel?: boolean }) {
  return (
    <NodeDiagram
      nodes={NODES}
      edges={EDGES}
      panel={panel}
      label="模型流程：一則留言轉成字詞統計（31,443 維）或語意向量（1,024 維，PCA 壓成 64 維），二選一，接上前兩人答案的 8 個特徵，交給邏輯迴歸輸出會有爭議的機率，排序後取前 10% 送人工檢查。調參用 GridSearchCV 加 GroupKFold，以題目分組。"
    />
  );
}
