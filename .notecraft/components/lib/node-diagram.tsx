import { useId, useState } from "react";
import type { ComponentType } from "react";
import { useReducedMotion } from "motion/react";

// 共用的節點圖（仿 C4 容器圖）：類型小字、粗體名稱、說明行、帶字的箭頭、虛線系統邊界。
// 點任一方框：相關的箭頭亮起、其他淡掉，右側面板（panel）顯示說明。
// 這不是生成元件，是 @ai-visualize 元件與簡報共用的繪圖底層；各圖的資料放在各自的檔案。
// 座標用 viewBox 單位（預設 1440×620），投影片上約 1:1，文件裡等比縮小並可橫向捲動。

// trendlink-design 色票
export const C = {
  navy: "#1b4f9c", // --blue-700
  navySoft: "#eef4fb", // --blue-50
  gold: "#ed9b26", // --orange-400
  goldInk: "#a04f15", // --orange-700（金色上的文字）
  goldSoft: "#fdf4e6", // --orange-50
  red: "#d64545", // --danger-500
  redSoft: "#fbeaea", // --danger-50
  ink: "#262e3d", // --neutral-800
  body: "#3a4456", // --neutral-700
  muted: "#6c798e", // --neutral-500
  line: "#9aa6b8", // --neutral-400（只當線色）
  border: "#e1e6ee", // --neutral-200
  sunken: "#f6f8fb", // --neutral-50
  white: "#ffffff", // --neutral-0
} as const;

const FONT = "'Noto Sans TC', 'PingFang TC', 'Inter', -apple-system, sans-serif";

// step：主線方框；emph：主線重點（淡藍底、粗框）；gold：要記住的那一格（淡金底）；
// external／guard：虛線框（外部輸入、檢查與輔助）；store：資料或模型（小圓角）；
// weak：沒用、被排除的選項（灰框灰字）；bad：禁止或失靈（淡紅底）
export type DKind = "step" | "emph" | "gold" | "external" | "guard" | "store" | "weak" | "bad";
export type Tone = "navy" | "gold" | "muted" | "forbid";
export type Anchor = "start" | "middle" | "end";

export type DNode = {
  id: string;
  kind: DKind;
  type?: string;
  title: string;
  sub?: string[];
  desc?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  icon?: ComponentType<{ size?: number }>;
  titleSize?: number;
};

export type DEdge = {
  from: string;
  to: string;
  pts: [number, number][];
  label?: string;
  at?: [number, number, Anchor];
  tone?: Tone;
  dashed?: boolean;
  full?: string;
};

export type DBoundary = { x: number; y: number; w: number; h: number; label: string; tone?: "navy" | "muted" };
export type DNote = { x: number; y: number; text: string; anchor?: Anchor; size?: number; tone?: "navy" | "gold" | "muted" | "ink"; bold?: boolean };

const TONE: Record<Tone, string> = { navy: C.navy, gold: C.gold, muted: C.line, forbid: C.red };

function textW(s: string, size: number): number {
  let w = 0;
  for (const ch of s) w += /[\u0000-ÿ]/.test(ch) ? size * 0.56 : size;
  return w;
}

function look(kind: DKind) {
  switch (kind) {
    case "emph":
      return { fill: C.navySoft, stroke: C.navy, sw: 2.5, dash: false, type: C.navy, title: C.ink };
    case "gold":
      return { fill: C.goldSoft, stroke: C.gold, sw: 2.5, dash: false, type: C.goldInk, title: C.ink };
    case "external":
    case "guard":
      return { fill: C.white, stroke: C.muted, sw: 1.5, dash: true, type: C.muted, title: C.ink };
    case "store":
      return { fill: C.white, stroke: C.navy, sw: 1.5, dash: false, type: C.muted, title: C.ink };
    case "weak":
      return { fill: C.sunken, stroke: C.line, sw: 1.5, dash: false, type: C.muted, title: C.muted };
    case "bad":
      return { fill: C.redSoft, stroke: C.red, sw: 2, dash: false, type: C.red, title: C.ink };
    default:
      return { fill: C.white, stroke: C.navy, sw: 1.5, dash: false, type: C.navy, title: C.ink };
  }
}

export function NodeDiagram({
  nodes,
  edges,
  boundaries = [],
  notes = [],
  width = 1440,
  height = 620,
  label,
  panel = true,
  minWidth = 900,
}: {
  nodes: DNode[];
  edges: DEdge[];
  boundaries?: DBoundary[];
  notes?: DNote[];
  width?: number;
  height?: number;
  label: string;
  panel?: boolean;
  minWidth?: number;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const reduce = useReducedMotion();
  const [selected, setSelected] = useState<string | null>(null);
  const fade = reduce ? undefined : "opacity 220ms cubic-bezier(0.4, 0, 0.2, 1)";
  const touches = (e: DEdge) => selected !== null && (e.from === selected || e.to === selected);
  const related = new Set<string>();
  if (selected) {
    related.add(selected);
    edges.forEach((e) => {
      if (touches(e)) {
        related.add(e.from);
        related.add(e.to);
      }
    });
  }
  const byId = (id: string) => nodes.find((n) => n.id === id) as DNode;
  const sel = selected ? byId(selected) : null;
  const noteFill = { navy: C.navy, gold: C.goldInk, muted: C.muted, ink: C.ink } as const;

  return (
    <div className="not-prose flex w-full flex-wrap items-start gap-3">
      <div className={panel ? "min-w-0 flex-[3_1_620px] overflow-x-auto" : "w-full"}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          width="100%"
          role="img"
          aria-label={label}
          style={{ minWidth: panel ? minWidth : undefined, fontFamily: FONT, display: "block" }}
          onClick={() => setSelected(null)}
        >
          <defs>
            {(Object.keys(TONE) as Tone[]).map((k) => (
              <marker
                key={k}
                id={`${uid}-arrow-${k}`}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M0 0 L10 5 L0 10 z" fill={TONE[k]} />
              </marker>
            ))}
          </defs>

          {boundaries.map((b, i) => (
            <g key={i} aria-hidden="true">
              <rect
                x={b.x}
                y={b.y}
                width={b.w}
                height={b.h}
                rx={18}
                fill={C.sunken}
                stroke={b.tone === "muted" ? C.line : C.navy}
                strokeOpacity={b.tone === "muted" ? 0.8 : 0.4}
                strokeDasharray="10 6"
              />
              <text
                x={b.x + b.w / 2}
                y={b.y + 26}
                textAnchor="middle"
                fontSize={19}
                fontWeight={700}
                fill={b.tone === "muted" ? C.muted : C.navy}
              >
                {b.label}
              </text>
            </g>
          ))}

          {notes.map((n, i) => (
            <text
              key={i}
              aria-hidden="true"
              x={n.x}
              y={n.y}
              textAnchor={n.anchor ?? "start"}
              fontSize={n.size ?? 17}
              fontWeight={n.bold ? 700 : 400}
              fill={noteFill[n.tone ?? "muted"]}
            >
              {n.text}
            </text>
          ))}

          {nodes.map((n) => {
            const s = look(n.kind);
            const isSel = n.id === selected;
            const sub = n.sub ?? [];
            const ts = n.titleSize ?? 25;
            const typeH = n.type ? 30 : 0;
            const blockH = typeH + ts + sub.length * 26 + (sub.length ? 4 : 0);
            const top = n.y + (n.h - blockH) / 2;
            const pad = 18;
            const dim = selected !== null && !related.has(n.id);
            const Icon = n.icon;
            return (
              <g
                key={n.id}
                aria-hidden="true"
                onClick={(ev) => {
                  ev.stopPropagation();
                  setSelected(isSel ? null : n.id);
                }}
                style={{ cursor: "pointer", opacity: dim ? 0.35 : 1, transition: fade }}
              >
                <rect
                  x={n.x}
                  y={n.y}
                  width={n.w}
                  height={n.h}
                  rx={n.kind === "store" ? 8 : 14}
                  fill={s.fill}
                  stroke={isSel ? C.ink : s.stroke}
                  strokeWidth={isSel ? 3 : s.sw}
                  strokeDasharray={s.dash ? "7 5" : undefined}
                />
                {n.type && (
                  <>
                    {Icon && (
                      <g color={s.type}>
                        <svg x={n.x + pad} y={top + 3} width={18} height={18} overflow="visible">
                          <Icon size={18} />
                        </svg>
                      </g>
                    )}
                    <text x={n.x + pad + (Icon ? 24 : 0)} y={top + 18} fontSize={16} fill={s.type}>
                      {n.type}
                    </text>
                  </>
                )}
                <text x={n.x + pad} y={top + typeH + ts * 0.86} fontSize={ts} fontWeight={700} fill={s.title}>
                  {n.title}
                </text>
                {sub.map((l, i) => (
                  <text
                    key={i}
                    x={n.x + pad}
                    y={top + typeH + ts + 4 + 20 + i * 26}
                    fontSize={17}
                    fill={n.kind === "weak" ? C.muted : C.body}
                  >
                    {l}
                  </text>
                ))}
              </g>
            );
          })}

          {/* 箭頭畫在方框之後，穿過方框的線才看得到 */}
          {edges.map((e, i) => {
            const tone = e.tone ?? "navy";
            const at = e.at;
            const size = 16;
            const tw = e.label ? textW(e.label, size) + 12 : 0;
            const lx = at ? (at[2] === "end" ? at[0] - tw + 6 : at[2] === "middle" ? at[0] - tw / 2 : at[0] - 6) : 0;
            const on = touches(e);
            const opacity = selected === null || on ? 1 : 0.18;
            return (
              <g key={i} aria-hidden="true" style={{ opacity, transition: fade, pointerEvents: "none" }}>
                <polyline
                  points={e.pts.map((p) => p.join(",")).join(" ")}
                  fill="none"
                  stroke={TONE[tone]}
                  strokeWidth={on ? 3 : 2}
                  strokeDasharray={e.dashed || tone === "forbid" ? "6 5" : undefined}
                  markerEnd={`url(#${uid}-arrow-${tone})`}
                />
                {e.label && at && (
                  <>
                    <rect x={lx} y={at[1] - 17} width={tw} height={24} rx={5} fill={C.white} />
                    <text
                      x={at[0]}
                      y={at[1]}
                      textAnchor={at[2]}
                      fontSize={size}
                      fontWeight={tone === "forbid" ? 700 : 500}
                      fill={tone === "forbid" ? C.red : tone === "muted" ? C.muted : tone === "gold" ? C.goldInk : C.body}
                    >
                      {e.label}
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {panel && (
        <div aria-live="polite" className="min-h-[280px] flex-[1_1_240px] rounded-xl border border-[#e1e6ee] bg-white p-4">
          {sel ? (
            <>
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-base font-semibold text-[#262e3d]">{sel.title}</span>
                {sel.type && (
                  <span className="rounded bg-[#eef4fb] px-1.5 py-0.5 font-mono text-xs text-[#1b4f9c]">{sel.type}</span>
                )}
              </div>
              {sel.desc && <span className="mt-2 block text-sm leading-relaxed text-[#3a4456]">{sel.desc}</span>}
              <div className="mt-3 space-y-1.5">
                {edges.filter((e) => touches(e) && e.full).map((e) => {
                  const out = e.from === sel.id;
                  const other = byId(out ? e.to : e.from);
                  const forbid = e.tone === "forbid";
                  return (
                    <div key={`${e.from}-${e.to}`} className="flex items-start gap-2 text-sm">
                      <span
                        className={
                          "shrink-0 rounded px-1.5 py-0.5 text-xs font-medium " +
                          (forbid ? "bg-[#fbeaea] text-[#d64545]" : "bg-[#eef4fb] text-[#1b4f9c]")
                        }
                      >
                        {out ? `→ ${other.title}` : `← ${other.title}`}
                      </span>
                      <span className="text-[#3a4456]">{e.full}</span>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <span className="block text-sm leading-relaxed text-[#6c798e]">
              點任一方框看說明，相關的箭頭會亮起來。再點一次或點空白處取消。
            </span>
          )}
        </div>
      )}
    </div>
  );
}
