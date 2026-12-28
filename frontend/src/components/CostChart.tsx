import { useState } from "react";
import { dollars, monthName, monthShort, ticks } from "../costs";

export interface CostColumn { month: string; parts: { key: string; name: string; dollars: number }[]; total: number }

const W = 640, H = 240, LEFT = 56, BOTTOM = 26, TOP = 22;

/** Consum de cada mes, apilat per projecte. Triar una columna canvia el mes de tota la pàgina. */
export function CostChart({ columns, selected, onSelect }: { columns: CostColumn[]; selected: string; onSelect: (month: string) => void }) {
  const [over, setOver] = useState<string | null>(null);
  const marks = ticks(Math.max(...columns.map((c) => c.total)));
  const top = marks[marks.length - 1] ?? 1;
  const y = (value: number) => TOP + (H - TOP - BOTTOM) * (1 - value / top);
  const slot = (W - LEFT) / columns.length;
  const bar = 24;
  const center = (i: number) => LEFT + slot * (i + 0.5);
  const shown = columns.findIndex((c) => c.month === over);
  const tip = columns[shown];
  return (
    <div className="cost-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Consum d'AWS de cada mes, per projecte">
        {marks.map((t) => (
          <g key={t}>
            <line className="cost-grid" x1={LEFT} x2={W} y1={y(t)} y2={y(t)} />
            <text className="cost-axis" x={LEFT - 8} y={y(t) + 4} textAnchor="end">{t.toLocaleString("ca-ES")} $</text>
          </g>
        ))}
        {columns.map((c, i) => {
          let base = 0;
          const x = center(i) - bar / 2;
          const last = c.parts.length - 1;
          return (
            <g
              key={c.month} className={`cost-col${c.month === selected ? " on" : ""}`} role="button" tabIndex={0} aria-pressed={c.month === selected}
              aria-label={`${monthName(c.month)}: ${dollars(c.total)}. ${c.parts.map((p) => `${p.name}, ${dollars(p.dollars)}`).join("; ")}`}
              onClick={() => onSelect(c.month)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(c.month); } }}
              onPointerEnter={() => setOver(c.month)} onPointerLeave={() => setOver(null)} onFocus={() => setOver(c.month)} onBlur={() => setOver(null)}
            >
              <rect className="cost-hit" x={LEFT + slot * i} y={0} width={slot} height={H} />
              {c.parts.map((p, n) => {
                const from = y(base);
                base += p.dollars;
                const to = y(base);
                const height = Math.max(from - to - (n < last ? 2 : 0), 0.5); // 2 px d'aire entre trossos
                return <rect key={p.key} className={`cost-fill p-${p.key || "cap"}`} x={x} y={from - height} width={bar} height={height} />;
              })}
              {c.total > 0 && <text className="cost-value" x={center(i)} y={y(c.total) - 7} textAnchor="middle">{c.total.toLocaleString("ca-ES", { maximumFractionDigits: 0 })} $</text>}
              <text className="cost-axis" x={center(i)} y={H - 7} textAnchor="middle">{monthShort(c.month)}</text>
            </g>
          );
        })}
        <line className="cost-base" x1={LEFT} x2={W} y1={y(0)} y2={y(0)} />
      </svg>
      {tip && (
        <div className={`cost-tip${shown >= columns.length / 2 ? " left" : ""}`} style={{ left: `${(center(shown) / W) * 100}%` }} aria-hidden="true">
          <strong>{monthName(tip.month)}</strong>
          {tip.parts.map((p) => <span key={p.key}><i className={`cost-dot p-${p.key || "cap"}`} />{p.name}<b>{dollars(p.dollars)}</b></span>)}
          <span className="cost-tip-total">Total<b>{dollars(tip.total)}</b></span>
        </div>
      )}
    </div>
  );
}
