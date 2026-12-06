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
import { Cards, Chart, Compare, Kpi, Layers, Rows, Stages, Triad } from "@/components/deck/blocks";

import AnnotationRevealSetup from "@notes/components/annotation-reveal-setup";
import AnnotationCountLeakage from "@notes/components/annotation-count-leakage";
import ReviewRoutingFlow from "@notes/components/review-routing-flow";
import MetricSaturation from "@notes/components/metric-saturation";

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

function ProblemPage({ dark, live, area }: CustomSlideProps) {
  const rightW = 440;
  return (
    <div style={{ display: "flex", gap: DGAP.lg, height: area.h }}>
      <Fit w={area.w - rightW - DGAP.lg} h={area.h} live={live} dark={dark} label="annotation-reveal-setup">
        <AnnotationRevealSetup />
      </Fit>
      <Kpi
        dark={dark}
        items={[
          {
            label: "前兩人意見一致的題目裡",
            value: "1／4",
            sub: "第三個人其實會給不同答案。只看前兩人，這些題全部會被當成「沒問題」",
            tone: "orange",
          },
        ]}
        style={{ width: rightW, flex: "none", height: 360, alignSelf: "center" }}
      />
    </div>
  );
}

// ── 3 做法與評分 ────────────────────────────────────────────

function TaskPage({ dark }: CustomSlideProps) {
  return (
    <>
      <Stages
        dark={dark}
        items={[
          { tag: "輸入", icon: "file", title: "留言 ＋ 前兩人的答案", desc: "第三人的答案藏起來" },
          { tag: "模型", icon: "gauge", title: "算出「會有爭議」的機率", desc: "一個二元分類問題" },
          { tag: "排序", icon: "trend-up", title: "機率高的排前面", desc: "當作人工檢查的順序" },
          { tag: "檢查", icon: "users", title: "人力只夠看前 10%", desc: "從最上面開始看", variant: "active" },
        ]}
        style={{ flex: "none" }}
      />
      <Rows
        dark={dark}
        heading="怎麼算分數"
        items={[
          {
            icon: "target",
            k: "抓到率（Recall@10%）",
            v: "只檢查排名前 10% 的題目時，抓到了全部爭議題的幾成。越高越好",
            tone: "blue",
          },
          { icon: "gauge", k: "隨便挑", v: "大約 10%：檢查 10% 的題目，就只抓到 10% 的爭議題" },
          {
            icon: "info",
            k: "舉例",
            v: "100 題裡有 25 題有爭議；檢查排名前 10 題，抓到其中 5 題 → 抓到率 5／25 = 20%",
          },
        ]}
      />
    </>
  );
}

// ── 4 難題 ──────────────────────────────────────────────────

function RoutingPage({ dark, live, area }: CustomSlideProps) {
  return (
    <Fit w={area.w} h={area.h} live={live} dark={dark} label="review-routing-flow" base={760}>
      <ReviewRoutingFlow />
    </Fit>
  );
}

// ── 5 資料 ──────────────────────────────────────────────────

function DataPage({ dark, live, area }: CustomSlideProps) {
  const rightW = 600;
  return (
    <div style={{ display: "flex", gap: DGAP.lg, height: area.h }}>
      <Fit w={area.w - rightW - DGAP.lg} h={area.h} live={live} dark={dark} label="annotation-count-leakage">
        <AnnotationCountLeakage />
      </Fit>
      <Rows
        dark={dark}
        items={[
          {
            icon: "database",
            k: "GoEmotions",
            v: "Reddit 留言的情緒標註，4 類：正面、負面、模糊、中立。Google 公開資料，Apache-2.0 授權",
          },
          { icon: "users", k: "只用恰好 3 人標的題", v: "共 31,603 題，其中約一半有爭議" },
          { icon: "layers", k: "同一題不跨兩邊", v: "訓練 70%、驗證 15%、測試 15%，以題目為單位切" },
        ]}
        style={{ width: rightW, flex: "none" }}
      />
    </div>
  );
}

// ── 6 方法 ──────────────────────────────────────────────────

const LOOKUP = [
  { label: "都說中立", rate: 43.8 },
  { label: "都說模糊", rate: 34.7 },
  { label: "都說負面", rate: 22.0 },
  { label: "都說正面", rate: 12.1 },
];

function MethodPage({ dark, live, area }: CustomSlideProps) {
  const rightW = 560;
  return (
    <div style={{ display: "flex", gap: DGAP.lg, height: area.h }}>
      <Rows
        dark={dark}
        items={[
          { n: "1", k: "隨便排", v: "基準線" },
          { n: "2", k: "查表", v: "只看前兩人同意的是哪個標籤，不用訓練（右圖）" },
          { n: "3", k: "字詞統計 ＋ 邏輯迴歸", v: "看留言裡出現哪些字（TF-IDF）" },
          { n: "4", k: "換更複雜的模型", v: "同樣的字詞統計，改用梯度提升樹（Gradient Boosting）" },
          {
            n: "5",
            k: "語意向量 ＋ 邏輯迴歸",
            v: "用預訓練模型把整句話的意思轉成數字（BGE-M3）",
            tone: "blue",
          },
        ]}
        style={{ flex: 1, minWidth: 0 }}
      />
      <Chart
        dark={dark}
        live={live}
        heading="查表：前兩人都說…，最後有爭議的比例"
        variant="bar"
        data={LOOKUP}
        categoryKey="label"
        series={[{ key: "rate", label: "有爭議的比例", tone: "orange" }]}
        unit="%"
        width={rightW}
        height={area.h}
        style={{ flex: "none" }}
      />
    </div>
  );
}

// ── 技術實作 ────────────────────────────────────────────────
// 文件裡的 module-pipeline／tech-stack-architecture 元件太密，投影時字太小，
// 這裡用原子重畫成大字版；數字與 docs/40-tech-stack.mdx 一致。

function ArchPage({ dark }: CustomSlideProps) {
  return (
    <Layers
      dark={dark}
      axis={["原始資料", "結果"]}
      layers={[
        {
          n: "4",
          label: "模型與分析",
          desc: "五種方法排序、評分、錯誤分析",
          items: ["models.py", "metrics.py", "error_analysis.py"],
          emphasis: true,
        },
        {
          n: "3",
          label: "特徵",
          desc: "把留言變成數字，再接上前兩人的答案",
          items: ["字詞統計 TF-IDF", "語意向量 BGE-M3", "前兩人答案 8 個特徵"],
        },
        {
          n: "2",
          label: "資料協議",
          desc: "切訓練／測試、藏起第三人的答案",
          items: ["以題目為單位切分", "隨機揭露 2 份", "5 次重做"],
        },
        {
          n: "1",
          label: "取得資料",
          desc: "下載、只留恰好 3 人標的題、去重",
          items: ["Hugging Face", "GoEmotions", "31,603 題"],
        },
      ]}
    />
  );
}

function FlowPage({ dark }: CustomSlideProps) {
  return (
    <>
      <Stages
        dark={dark}
        items={[
          { tag: "輸入", icon: "file", title: "一則留言", desc: "＋ 前兩人的答案" },
          { tag: "轉成數字", icon: "layers", title: "字詞統計 或 語意向量", desc: "BGE-M3 1,024 維 → PCA 壓成 64 維" },
          { tag: "接上", icon: "users", title: "前兩人的答案", desc: "同意了哪個標籤等 8 個特徵" },
          { tag: "分類器", icon: "gauge", title: "邏輯迴歸", desc: "輸出「會有爭議」的機率" },
          { tag: "輸出", icon: "trend-up", title: "排序，取前 10%", desc: "送去人工檢查", variant: "active" },
        ]}
        style={{ flex: "none" }}
      />
      <Kpi
        dark={dark}
        items={[
          { label: "字詞統計的維度", value: "31,451", sub: "每個字或兩字詞一欄" },
          { label: "語意向量的維度", value: "1,024 → 64", sub: "PCA 降維，交叉驗證選出 64" },
          { label: "訓練資料", value: "73,596", sub: "列：2 萬多題 × 5 次重做疊在一起" },
          { label: "自動化測試", value: "91", sub: "檢查答案沒有被偷看", tone: "blue", emphasis: true },
        ]}
      />
    </>
  );
}

function StackPage({ dark }: CustomSlideProps) {
  return (
    <>
    <Cards
      dark={dark}
      columns={5}
      items={[
        { icon: "settings", title: "環境", points: ["Python 3.13", "uv 鎖定所有版本"], meta: "換台電腦也能重跑" },
        { icon: "database", title: "資料處理", points: ["pandas", "NumPy", "pyarrow"], meta: "讀寫與整理資料" },
        {
          icon: "gauge",
          title: "機器學習",
          points: ["scikit-learn", "邏輯迴歸", "梯度提升樹", "Pipeline", "GridSearchCV"],
          meta: "主力，課堂教過的",
          recommended: true,
          badge: "主力",
        },
        {
          icon: "layers",
          title: "語意向量",
          points: ["sentence-transformers", "BGE-M3 模型", "torch（Apple 晶片）"],
          meta: "在自己的筆電上算",
        },
        { icon: "check", title: "品質", points: ["pytest 91 項測試", "ruff 程式檢查"], meta: "防洩漏、確保可重現" },
      ]}
      style={{ flex: "none", height: 430 }}
    />
    <Kpi
      dark={dark}
      items={[
        { label: "語意向量：編碼 3 萬則留言", value: "248", unit: "秒", sub: "筆電 Apple 晶片，只算一次", tone: "blue", emphasis: true },
        { label: "語意向量：調參", value: "395", unit: "秒", sub: "試 72 組參數" },
        { label: "字詞統計：調參", value: "13", unit: "秒", sub: "試 12 組參數" },
        { label: "語意模型大小", value: "2.3", unit: "GB", sub: "這就是要付的代價" },
      ]}
    />
    </>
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

function ConclusionPage({ dark }: CustomSlideProps) {
  return (
    <Triad
      dark={dark}
      chip="一句話"
      statement="先用查表；真的要用模型，就升級「看文字的方式」"
      emphasis="升級「看文字的方式」"
      items={[
        { icon: "check", label: "查表就很強", desc: "不用訓練，就拿到最好方法的 85%" },
        { icon: "trend-up", label: "語意向量最好", desc: "5 次都贏，比查表多 3.2 個百分點" },
        { icon: "gauge", label: "代價要算清楚", desc: "要多裝 2.3 GB 模型、每次重算約 4 分鐘" },
      ]}
      tone="blue"
    />
  );
}

// ── 11 學到的事 ─────────────────────────────────────────────

function LessonsPage({ dark }: CustomSlideProps) {
  return (
    <Rows
      dark={dark}
      items={[
        {
          icon: "database",
          k: "資料會偷偷給答案",
          v: "「幾個人標」本身就透露有沒有爭議：4–5 人標的題，85% 以上有爭議",
          noteLabel: "怎麼處理",
          note: "只取恰好 3 人標的題，不把人數當線索",
        },
        {
          icon: "gauge",
          k: "分數可能會失靈",
          v: "用全部測試題評分，所有方法都是 20.1%，分不出好壞",
          noteLabel: "怎麼處理",
          note: "改在「看起來一致」的難題上比",
        },
        {
          icon: "target",
          k: "對照組要夠強",
          v: "拿亂猜當對照，模型看起來贏很多；拿查表當對照，差距才是真的",
          noteLabel: "怎麼處理",
          note: "補上查表這條基準，重做 5 次逐次比",
        },
      ]}
    />
  );
}

// ── 附錄 ────────────────────────────────────────────────────

function SaturationPage({ dark, live, area }: CustomSlideProps) {
  return (
    <Fit w={area.w} h={area.h} live={live} dark={dark} label="metric-saturation">
      <MetricSaturation />
    </Fit>
  );
}

function ConfusionPage({ dark }: CustomSlideProps) {
  return (
    <Compare
      dark={dark}
      axis="同一預算"
      left={{
        tag: "字詞統計 ＋ 邏輯迴歸",
        name: "門檻 0.4386（取自驗證集）",
        tone: "muted",
        rows: [
          ["抓對（TP）／誤報（FP）", "786／845"],
          ["漏掉（FN）／正確放過（TN）", "3,110／11,050"],
          ["Precision", "0.481"],
          ["Recall", "0.202"],
        ],
        cons: ["送出去的題目裡，不到一半真的有爭議"],
      }}
      right={{
        tag: "語意向量 ＋ 邏輯迴歸",
        name: "門檻 0.4494（取自驗證集）",
        tone: "blue",
        badge: "送得少、命中準",
        rows: [
          ["抓對（TP）／誤報（FP）", "791／710"],
          ["漏掉（FN）／正確放過（TN）", "3,105／11,185"],
          ["Precision", "0.527"],
          ["Recall", "0.203"],
        ],
        pros: ["抓到的一樣多，卻少送 130 題（1,501 對 1,631）"],
      }}
    />
  );
}

// ── Deck ────────────────────────────────────────────────────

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
      callout: {
        icon: "target",
        text: "同一題請 3 個人標。有人意見不同，就要人工檢查。目標：提早找出可能有爭議的題目，讓人先看。",
      },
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
      callout: {
        icon: "alert",
        tone: "warning",
        text: "標越多人的題越常有爭議，因為是先發現有爭議才加派人手。所以只用恰好 3 人標的題。",
      },
    },
    {
      layout: "custom",
      nav: "方法",
      num: "02",
      eyebrow: "資料與做法",
      title: "五種方法，從不用訓練的查表到語意模型",
      render: MethodPage,
      footnotes: [{ n: "*", text: "模型都用交叉驗證調參數；同一題不會同時出現在訓練與驗證。" }],
    },
    {
      layout: "section",
      nav: "技術實作",
      num: "03",
      eyebrow: "技術實作",
      title: "這些東西是怎麼做出來的",
      subtitle: "整體架構、模型流程、用到的工具",
    },
    {
      layout: "custom",
      nav: "專案架構",
      num: "03",
      eyebrow: "技術實作",
      title: "整體架構：四層，由下往上",
      titleNote: "每一層只用下一層的輸出",
      render: ArchPage,
    },
    {
      layout: "custom",
      nav: "模型流程",
      num: "03",
      eyebrow: "技術實作",
      title: "一則留言怎麼變成一個分數",
      render: FlowPage,
      callout: {
        icon: "lock",
        text: "同一題在 5 次重做裡會出現 5 次，所以交叉驗證以「題目」分組（GroupKFold），同一題不會同時出現在訓練和驗證。",
      },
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
    {
      layout: "custom",
      nav: "附錄：分數失靈",
      eyebrow: "附錄 · Q&A 備用",
      title: "為什麼不用全部測試題來比：所有方法都卡在 20.1%",
      render: SaturationPage,
    },
    {
      layout: "custom",
      nav: "附錄：混淆矩陣",
      eyebrow: "附錄 · Q&A 備用",
      title: "混淆矩陣：抓到的一樣多，語意向量誤報較少",
      titleNote: "5 次相加",
      render: ConfusionPage,
    },
  ],
};

export default deck;
