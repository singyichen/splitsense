"""把講稿與 Q&A 原稿排成兩頁 A4 雙欄 PDF（正面講稿、背面 Q&A）。

    uv run --no-project --with playwright python scripts/export_script_pdf.py

來源：slides/30-presentation.講稿.md（`## N` 分頁、「（約 N 秒）」計時）
與 slides/30-presentation.QA.md（`##` 分組、`###` 問題、〔…〕投影片頁碼）。
輸出 slides/30-presentation.講稿.pdf（進版控）。字級會自動縮到每面剛好一頁 A4。
改講稿請改 .md 再重跑，不要直接改 PDF。
"""

from __future__ import annotations

import argparse
import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SLIDES = ROOT / "slides"

# 投影片標題（與 deck 頁面一致）；講稿 .md 只有頁碼，標題在這裡對照
TITLES = {
    1: "封面",
    2: "問題",
    3: "資料與前處理",
    4: "整體架構",
    5: "五種方法",
    6: "三種方法流程",
    7: "調參與 PCA",
    8: "訓練曲線",
    9: "評估方式",
    10: "結果",
    11: "混淆矩陣",
    12: "錯誤分析",
    13: "結論",
    14: "A1 人數洩漏",
    15: "A2 全部題目",
    16: "A3 對照組",
    17: "A4 課程對照",
    18: "A5 重做 5 次",
    19: "A6 贏查表嗎",
    20: "A7 查表排序",
    21: "A8 特徵",
}
MAIN_LAST = 13
TIMING = re.compile(r"^（約\s*(\d+)\s*秒）$")
APPENDIX_NOTE = re.compile(r"^（附錄・Q&A 備用.*）$")
SLIDE_REF = re.compile(r"〔(.+?)〕")


CSS = """
@page { size: A4; margin: 0 }
:root { --fs: 9.6pt; --blue: #1f5fa8; --orange: #c8620f; --ink: #1e2430; --mute: #6b7280;
  --line: #d9dee6 }
* { box-sizing: border-box }
body { margin: 0; font-family: "PingFang TC", "Noto Sans TC", sans-serif; color: var(--ink) }
.page { width: 210mm; height: 297mm; padding: 9mm 10mm 8mm; overflow: hidden;
  page-break-after: always; display: flex; flex-direction: column; font-size: var(--fs);
  line-height: 1.5 }
header { display: flex; justify-content: space-between; align-items: baseline;
  border-bottom: 1.6pt solid var(--blue); padding-bottom: 1.6mm; margin-bottom: 2.2mm }
header h1 { margin: 0; font-size: 1.75em; color: var(--blue); font-weight: 600 }
header span { color: var(--mute); font-size: .92em }
.cols { column-count: 2; column-gap: 6mm; column-fill: balance }
.card { border-bottom: .5pt solid var(--line); padding: .6mm 0 1mm }
.card p { orphans: 2; widows: 2 }
.card h3 { break-after: avoid; display: flex; align-items: center; gap: 1.6mm; margin: 0 0 .3mm;
  font-size: 1.06em; color: var(--blue) }
.card h3 b { font-weight: 600; flex: 1 }
.badge { display: inline-block; min-width: 1.5em; text-align: center;
  background: var(--blue); color: #fff;
  border-radius: 2pt; font-size: .9em; line-height: 1.45 }
.badge.alt { background: var(--orange) }
.card.app h3 { color: var(--orange) }
.secs { color: var(--orange); font-size: .92em; font-weight: 400 }
.card p { margin: 0 }
h2.app { margin: 2.4mm 0 1mm; font-size: 1.12em; color: var(--orange); font-weight: 600 }
.group { break-after: avoid; margin: 1.4mm 0 .8mm; font-size: 1.1em; color: var(--orange);
  font-weight: 600;
  border-bottom: .8pt solid var(--orange); padding-bottom: .4mm }
.qa { break-inside: avoid; margin-bottom: 1.3mm }
.q { font-weight: 600; color: var(--blue) }
.qmark { color: var(--orange); margin-right: 1.4mm }
.ref { color: var(--mute); white-space: nowrap }
"""


def esc(text: str) -> str:
    return html.escape(text, quote=False)


def read_script(path: Path) -> dict[int, tuple[list[str], int | None]]:
    """回傳 {頁碼: (段落, 秒數)}。"""
    pages: dict[int, tuple[list[str], int | None]] = {}
    for block in re.split(r"^## ", path.read_text(encoding="utf-8"), flags=re.M)[1:]:
        head, _, body = block.partition("\n")
        paras, secs = [], None
        for para in (p.strip() for p in body.split("\n\n")):
            if not para or APPENDIX_NOTE.match(para):
                continue
            if m := TIMING.match(para):
                secs = int(m.group(1))
                continue
            paras.append(para.replace("\n", ""))
        pages[int(head.strip())] = (paras, secs)
    return pages


def read_qa(path: Path) -> list[tuple[str, list[tuple[str, str, str]]]]:
    """回傳 [(分組, [(問題, 短答, 頁碼), ...]), ...]。"""
    groups: list[tuple[str, list[tuple[str, str, str]]]] = []
    for block in re.split(r"^## ", path.read_text(encoding="utf-8"), flags=re.M)[1:]:
        head, _, body = block.partition("\n")
        items = []
        for q in re.split(r"^### ", body, flags=re.M)[1:]:
            question, _, answer = q.partition("\n")
            answer = " ".join(answer.split())
            refs = SLIDE_REF.findall(answer)
            answer = SLIDE_REF.sub("", answer).strip()
            items.append((question.strip(), answer, "、".join(refs)))
        groups.append((head.strip(), items))
    return groups


def fmt_total(seconds: int) -> str:
    m, s = divmod(seconds, 60)
    return f"{m} 分 {s} 秒" if s else f"{m} 分鐘"


def card(n: int, paras: list[str], secs: int | None, appendix: bool) -> str:
    num = TITLES[n].split()[0] if appendix else str(n)
    title = TITLES[n].split(maxsplit=1)[1] if appendix else TITLES[n]
    badge = f'<span class="badge{" alt" if appendix else ""}">{n}</span>'
    label = f"{esc(num)} {esc(title)}" if appendix else esc(title)
    time = f'<span class="secs">{secs} 秒</span>' if secs else ""
    body = "".join(f"<p>{esc(p)}</p>" for p in paras)
    return f'<section class="card"><h3>{badge}<b>{label}</b>{time}</h3>{body}</section>'


def build_html(script: Path, qa: Path) -> str:
    pages = read_script(script)
    main = [n for n in sorted(pages) if n <= MAIN_LAST]
    appendix = [n for n in sorted(pages) if n > MAIN_LAST]
    total = sum(pages[n][1] or 0 for n in main)
    front = "".join(card(n, *pages[n], appendix=False) for n in main)
    back = "".join(card(n, *pages[n], appendix=True) for n in appendix)
    a_first, a_last = TITLES[appendix[0]].split()[0], TITLES[appendix[-1]].split()[0]

    meta = (
        f"正式第 1–{MAIN_LAST} 頁約 {fmt_total(total)}（上限 10 分鐘）"
        f"・附錄 {a_first}–{a_last} 報告時不翻"
    )
    qa_html = ""
    for group, items in read_qa(qa):
        qa_html += f'<h4 class="group">{esc(group)}</h4>'
        for q, a, ref in items:
            arrow = f' <span class="ref">→ {esc(ref)}</span>' if ref else ""
            qa_html += (
                f'<div class="qa"><div class="q"><span class="qmark">Q</span>{esc(q)}</div>'
                f'<div class="a">{esc(a)}{arrow}</div></div>'
            )

    return f"""<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><style>
{CSS}</style></head><body>
<div class="page"><header><h1>SplitSense 期末簡報講稿</h1>
<span>{meta}</span></header>
<div class="cols">{front}</div>
<h2 class="app">Q&amp;A 附錄（被問到再講）</h2>
<div class="cols">{back.replace('class="card"', 'class="card app"')}</div></div>
<div class="page"><header><h1>老師可能會問的問題</h1>
<span>短答＋可翻的投影片（{a_first}–{a_last}＝第 {appendix[0]}–{appendix[-1]} 頁）</span></header>
<div class="cols">{qa_html}</div></div>
</body></html>"""


# 試印時只留第 i 面、拿掉固定高度，溢出就會多出一頁
PROBE_JS = """([i, fs]) => document.querySelectorAll('.page').forEach((p, j) => {
  p.style.display = j === i ? '' : 'none';
  p.style.height = j === i ? 'auto' : '';
  p.style.setProperty('--fs', fs + 'pt');
})"""
RESET_JS = """sizes => document.querySelectorAll('.page').forEach((p, j) => {
  p.style.display = ''; p.style.height = '';
  p.style.setProperty('--fs', sizes[j] + 'pt');
})"""


def pdf_pages(page, index: int, fs: float) -> int:
    page.evaluate(PROBE_JS, [index, fs])
    return len(re.findall(rb"/Type\s*/Page[^s]", page.pdf(format="A4", print_background=True)))


def fit_font(page, index: int, lo: float = 6.0, hi: float = 11.0) -> float:
    """以實際列印的頁數二分搜尋：螢幕量到的高度和列印排版會差幾個百分點。"""
    while hi - lo > 0.05:
        mid = round((lo + hi) / 2, 3)
        lo, hi = (mid, hi) if pdf_pages(page, index, mid) == 1 else (lo, mid)
    return round(lo - lo % 0.05, 2)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--slug", default="30-presentation")
    ap.add_argument("--html", type=Path, help="另存 HTML 方便檢查版面")
    args = ap.parse_args()

    from playwright.sync_api import sync_playwright

    doc = build_html(SLIDES / f"{args.slug}.講稿.md", SLIDES / f"{args.slug}.QA.md")
    pdf_path = SLIDES / f"{args.slug}.講稿.pdf"
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome")  # 用本機 Chrome，免下載
        page = browser.new_page()
        page.set_content(doc, wait_until="load")
        page.emulate_media(media="print")
        n_pages = page.evaluate("document.querySelectorAll('.page').length")
        sizes = [fit_font(page, i) for i in range(n_pages)]
        page.evaluate(RESET_JS, sizes)
        if args.html:
            args.html.write_text(page.content(), encoding="utf-8")
        page.pdf(path=str(pdf_path), format="A4", print_background=True)
        browser.close()
    print(f"字級（每面）：{sizes} pt")
    print(f"PDF → {pdf_path}")


if __name__ == "__main__":
    main()
