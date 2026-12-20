"""把 notecraft 簡報（/present/<slug>）逐頁截圖，輸出 PDF 與 PPTX。

需要先開文件站（port 4326）：

    npm run docs

再另開一個 terminal：

    uv run --no-project --with playwright --with python-pptx \
        python scripts/export_deck.py --slug 30-presentation

playwright 與 python-pptx 不進 pyproject：它們只服務簡報匯出，跟實驗管線無關。
PDF 與 PPTX 寫到 slides/<OUTPUT_NAME>.pdf／.pptx（進版控）；
逐頁截圖寫到 artifacts/presentation/slides/（不進版控）。
PPTX 每頁是一張滿版圖片，互動元件以預設狀態截圖；要改字請改 deck 檔再重跑，不要在 PowerPoint 裡改。
"""

from __future__ import annotations

import argparse
import base64
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# 交件檔名（學號_姓名_Term_Project），PDF 與 PPTX 共用；講稿仍以 slug 命名
OUTPUT_NAME = "515661055_陳欣怡_Term_Project"
PAGE_READY_JS = (
    "n => [...document.querySelectorAll('header span')]"
    ".some(s => s.textContent.trim().startsWith(n + ' /'))"
)


def capture(url: str, out_dir: Path, scale: float) -> tuple[list[Path], list[str]]:
    from playwright.sync_api import sync_playwright

    out_dir.mkdir(parents=True, exist_ok=True)
    warnings: list[str] = []
    shots: list[Path] = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 2400, "height": 1500}, device_scale_factor=scale)
        page.on(
            "console",
            lambda m: warnings.append(m.text) if "[deck" in m.text or m.type == "error" else None,
        )
        page.goto(f"{url}#1", wait_until="networkidle")
        page.wait_for_selector("text=/\\d+ \\/ \\d+/")
        counter = page.locator("header span", has_text=re.compile(r"^\d+ / \d+$")).first
        total = int(counter.inner_text().split("/")[1])
        for i in range(1, total + 1):
            if i > 1:
                page.keyboard.press("ArrowRight")
            page.wait_for_function(PAGE_READY_JS, arg=i)
            page.wait_for_timeout(1500)  # 進場動畫、recharts 動畫與 Fit 的量測
            frame = page.locator('[style*="ncFade 220ms"]').first
            path = out_dir / f"slide-{i:02d}.png"
            frame.screenshot(path=str(path))
            shots.append(path)
            print(f"  {i:02d}/{total} {path.name}")
        browser.close()
    return shots, warnings


def build_pdf(shots: list[Path], pdf_path: Path) -> None:
    from playwright.sync_api import sync_playwright

    def b64(path: Path) -> str:
        return base64.b64encode(path.read_bytes()).decode()

    imgs = "".join(
        f'<div class="p"><img src="data:image/png;base64,{b64(s)}"></div>' for s in shots
    )
    html = (
        "<html><head><style>@page{size:1600px 900px;margin:0}"
        "body{margin:0}.p{width:1600px;height:900px;page-break-after:always;overflow:hidden}"
        ".p img{width:100%;height:100%;display:block}</style></head>"
        f"<body>{imgs}</body></html>"
    )
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        page.set_content(html, wait_until="load")
        page.pdf(path=str(pdf_path), width="1600px", height="900px", print_background=True)
        browser.close()


def read_notes(path: Path) -> dict[int, str]:
    """講稿檔以 `## N` 分頁，回傳 {頁碼: 內文}。"""
    if not path.exists():
        return {}
    notes: dict[int, str] = {}
    page = None
    for line in path.read_text(encoding="utf-8").splitlines():
        m = re.match(r"^##\s+(\d+)\s*$", line)
        if m:
            page = int(m.group(1))
            notes[page] = ""
        elif page is not None:
            notes[page] += line + "\n"
    return {k: v.strip() for k, v in notes.items()}


def build_pptx(shots: list[Path], pptx_path: Path, notes: dict[int, str]) -> None:
    from pptx import Presentation
    from pptx.util import Emu, Pt

    prs = Presentation()
    prs.slide_width = Emu(12192000)  # 13.333 in，16:9
    prs.slide_height = Emu(6858000)  # 7.5 in
    blank = prs.slide_layouts[6]
    for i, s in enumerate(shots, start=1):
        slide = prs.slides.add_slide(blank)
        slide.shapes.add_picture(str(s), 0, 0, width=prs.slide_width, height=prs.slide_height)
        if i in notes:
            # 講稿以空行分段；每段寫成備忘稿的一個段落，段後留白，報告者模式比較好讀
            paras = [" ".join(p.split("\n")).strip() for p in re.split(r"\n\s*\n", notes[i])]
            paras = [p for p in paras if p]
            tf = slide.notes_slide.notes_text_frame
            tf.text = paras[0] if paras else ""
            tf.paragraphs[0].space_after = Pt(10)
            for p in paras[1:]:
                para = tf.add_paragraph()
                para.text = p
                para.space_after = Pt(10)
    prs.save(str(pptx_path))


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--slug", default="30-presentation")
    ap.add_argument("--base", default="http://localhost:4326")
    ap.add_argument("--out", type=Path, default=ROOT / "slides", help="PDF 與 PPTX 的輸出資料夾")
    shots_default = ROOT / "artifacts" / "presentation" / "slides"
    ap.add_argument("--shots", type=Path, default=shots_default, help="逐頁截圖")
    ap.add_argument("--scale", type=float, default=1.5, help="device scale factor，影響圖片解析度")
    ap.add_argument("--name", default=OUTPUT_NAME, help="PDF 與 PPTX 的檔名（不含副檔名）")
    args = ap.parse_args()

    shot_dir = args.shots
    args.out.mkdir(parents=True, exist_ok=True)
    print(f"截圖 {args.base}/present/{args.slug}")
    shots, warnings = capture(f"{args.base}/present/{args.slug}", shot_dir, args.scale)

    pdf_path = args.out / f"{args.name}.pdf"
    pptx_path = args.out / f"{args.name}.pptx"
    build_pdf(shots, pdf_path)
    build_pptx(shots, pptx_path, read_notes(args.out / f"{args.slug}.講稿.md"))
    print(f"PDF  → {pdf_path}")
    print(f"PPTX → {pptx_path}")

    if warnings:
        print("\n瀏覽器警告（[deck] 溢出或錯誤）：")
        for w in dict.fromkeys(warnings):
            print(f"  {w}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
