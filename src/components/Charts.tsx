import { useState } from 'react';
import { formatCurrency, formatNumber } from '../engine/formatters';
import {
  CurrencyCode,
  MonthlySolarPoint,
  SolarPotentialResult,
  YearlyCashflowPoint,
} from '../types/solar';

interface MonthlyGenerationChartProps {
  data: MonthlySolarPoint[];
}

export function MonthlyGenerationChart({ data }: MonthlyGenerationChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 680;
  const height = 240;
  const padLeft = 52;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 32;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(
    100,
    ...data.map((d) => Math.max(d.generationKwh, d.consumptionKwh))
  );
  const yCeiling = Math.ceil(maxVal / 100) * 100;

  const barSlotW = plotW / data.length;
  const barW = Math.min(28, barSlotW * 0.56);

  const consumptionY =
    data.length > 0
      ? padTop + plotH - (data[0].consumptionKwh / yCeiling) * plotH
      : padTop + plotH;

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((fraction) => ({
    value: Math.round(yCeiling * fraction),
    y: padTop + plotH - fraction * plotH,
  }));

  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-amber-400 inline-block" aria-hidden="true" />
            <span>Simulated Solar Generation (kWh)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-sky-400 inline-block" aria-hidden="true" />
            <span>Monthly Demand ({formatNumber(data[0]?.consumptionKwh ?? 0)} kWh)</span>
          </span>
        </div>
        <div className="text-xs font-mono text-amber-300 tabular-nums min-h-[18px]">
          {activePoint ? (
            <span>
              {activePoint.month}: {formatNumber(activePoint.generationKwh)} kWh (
              {activePoint.netSurplusKwh >= 0 ? '+' : ''}
              {formatNumber(activePoint.netSurplusKwh)} net)
            </span>
          ) : (
            <span className="text-slate-400">Hover a month bar for details</span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Simulated monthly solar generation compared to household demand"
      >
        {gridLines.map((line) => (
          <g key={line.value}>
            <line
              x1={padLeft}
              x2={width - padRight}
              y1={line.y}
              y2={line.y}
              stroke="rgba(148,163,184,0.14)"
              strokeWidth="1"
            />
            <text
              x={padLeft - 8}
              y={line.y + 4}
              textAnchor="end"
              className="fill-slate-400 text-[10px] font-mono"
            >
              {line.value}
            </text>
          </g>
        ))}

        {data.map((point, idx) => {
          const barH = (point.generationKwh / yCeiling) * plotH;
          const x = padLeft + idx * barSlotW + (barSlotW - barW) / 2;
          const y = padTop + plotH - barH;
          const isHovered = hoveredIdx === idx;
          const exceedsDemand = point.generationKwh >= point.consumptionKwh;

          return (
            <g
              key={point.month}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={padLeft + idx * barSlotW}
                y={padTop}
                width={barSlotW}
                height={plotH}
                fill="transparent"
              />
              <rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(2, barH)}
                rx="4"
                fill={
                  isHovered
                    ? '#fde047'
                    : exceedsDemand
                    ? '#fbbf24'
                    : '#f59e0b'
                }
                opacity={isHovered ? 1 : 0.88}
              />
              <text
                x={padLeft + idx * barSlotW + barSlotW / 2}
                y={height - 10}
                textAnchor="middle"
                className={`text-[11px] font-medium ${
                  isHovered ? 'fill-amber-300' : 'fill-slate-400'
                }`}
              >
                {point.month}
              </text>
            </g>
          );
        })}

        <line
          x1={padLeft}
          x2={width - padRight}
          y1={consumptionY}
          y2={consumptionY}
          stroke="#38bdf8"
          strokeWidth="2"
          strokeDasharray="5 4"
        />
      </svg>
    </div>
  );
}

interface CostTrajectoryChartProps {
  series: YearlyCashflowPoint[];
  currency: CurrencyCode;
}

export function CostTrajectoryChart({ series, currency }: CostTrajectoryChartProps) {
  const [hoveredYear, setHoveredYear] = useState<number | null>(null);

  const width = 700;
  const height = 270;
  const padLeft = 72;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 34;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(
    1000,
    ...series.map((p) =>
      Math.max(p.costNoSolarCumulative, p.costSolarOnlyCumulative, p.costSolarBatteryCumulative)
    )
  );

  const toX = (year: number) => padLeft + (year / 25) * plotW;
  const toY = (val: number) => padTop + plotH - (val / maxVal) * plotH;

  const pathFor = (getter: (p: YearlyCashflowPoint) => number) =>
    series.map((p) => `${toX(p.year)},${toY(getter(p))}`).join(' ');

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(maxVal * f));
  const activePoint =
    hoveredYear !== null ? series.find((p) => p.year === hoveredYear) ?? null : null;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-rose-400 inline-block" aria-hidden="true" />
            <span>A. Without Solar</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-sky-400 inline-block" aria-hidden="true" />
            <span>B. Rooftop Solar Only</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-emerald-400 inline-block" aria-hidden="true" />
            <span>C. Solar + Battery Backup</span>
          </span>
        </div>

        <div className="text-xs font-mono text-amber-300 tabular-nums min-h-[18px]">
          {activePoint ? (
            <span>
              Yr {activePoint.year}: Grid {formatCurrency(activePoint.costNoSolarCumulative, currency)} ·
              Solar {formatCurrency(activePoint.costSolarOnlyCumulative, currency)} ·
              Hybrid {formatCurrency(activePoint.costSolarBatteryCumulative, currency)}
            </span>
          ) : (
            <span className="text-slate-400">Hover year to compare cumulative cost</span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Simulated cumulative electricity costs over 25 years comparing no solar, solar only, and solar with battery"
      >
        {yTicks.map((tick) => {
          const y = toY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="rgba(148,163,184,0.14)"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono"
              >
                {formatCurrency(tick, currency)}
              </text>
            </g>
          );
        })}

        <polyline
          fill="none"
          stroke="#fb7185"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={pathFor((p) => p.costNoSolarCumulative)}
        />
        <polyline
          fill="none"
          stroke="#38bdf8"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={pathFor((p) => p.costSolarOnlyCumulative)}
        />
        <polyline
          fill="none"
          stroke="#10b981"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={pathFor((p) => p.costSolarBatteryCumulative)}
        />

        {[1, 5, 10, 15, 20, 25].map((yr) => (
          <text
            key={yr}
            x={toX(yr)}
            y={height - 10}
            textAnchor="middle"
            className="fill-slate-400 text-[11px] font-mono"
          >
            Yr {yr}
          </text>
        ))}

        {series.map((pt) => {
          const cx = toX(pt.year);
          const isHovered = hoveredYear === pt.year;
          return (
            <g
              key={pt.year}
              onMouseEnter={() => setHoveredYear(pt.year)}
              onMouseLeave={() => setHoveredYear(null)}
              className="cursor-pointer"
            >
              <rect
                x={cx - plotW / 50}
                y={padTop}
                width={plotW / 25}
                height={plotH}
                fill="transparent"
              />
              {isHovered && (
                <>
                  <line
                    x1={cx}
                    x2={cx}
                    y1={padTop}
                    y2={padTop + plotH}
                    stroke="rgba(251,191,36,0.45)"
                    strokeWidth="1"
                  />
                  <circle cx={cx} cy={toY(pt.costNoSolarCumulative)} r="4" fill="#fb7185" />
                  <circle cx={cx} cy={toY(pt.costSolarOnlyCumulative)} r="4" fill="#38bdf8" />
                  <circle cx={cx} cy={toY(pt.costSolarBatteryCumulative)} r="4" fill="#10b981" />
                </>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

interface RoofFootprintDiagramProps {
  solar: SolarPotentialResult;
}

export function RoofFootprintDiagram({ solar }: RoofFootprintDiagramProps) {
  const maxShow = Math.min(36, Math.max(solar.maxPanelsByRoof, solar.recommendedPanels));
  const cols = 6;
  const rows = Math.max(2, Math.ceil(maxShow / cols));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <span className="font-medium text-white tabular-nums">
          {solar.recommendedPanels} / {solar.maxPanelsByRoof} panels fit
        </span>
        <span className="font-mono text-slate-400 tabular-nums">
          {solar.panelWattageW}W mono-PERC
        </span>
      </div>

      <div className="bg-[#060c1b] border border-white/10 rounded-xl p-4">
        <div
          className="grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          aria-label={`Roof footprint showing ${solar.recommendedPanels} active solar panels out of ${solar.maxPanelsByRoof} maximum capacity`}
        >
          {Array.from({ length: rows * cols }).map((_, idx) => {
            const isActive = idx < solar.recommendedPanels;
            const isAvailableSlot = idx < solar.maxPanelsByRoof;
            return (
              <div
                key={idx}
                className={`h-7 rounded-xs border transition-colors ${
                  isActive
                    ? 'bg-sky-950/90 border-amber-400/70 shadow-[inset_0_0_8px_rgba(56,189,248,0.28)]'
                    : isAvailableSlot
                    ? 'bg-slate-800/40 border-slate-600/45 border-dashed'
                    : 'bg-transparent border-transparent'
                }`}
              />
            );
          })}
        </div>
        {solar.maxPanelsByRoof > 36 && (
          <p className="mt-2 text-[11px] font-mono text-slate-400 tabular-nums">
            + {solar.maxPanelsByRoof - 36} additional panel slots available
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-3 h-3 rounded-xs bg-sky-950 border border-amber-400/70 inline-block"
            aria-hidden="true"
          />
          <span>Proposed Array ({solar.recommendedKw.toFixed(2)} kW)</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-3 h-3 rounded-xs bg-slate-800/60 border border-slate-600 border-dashed inline-block"
            aria-hidden="true"
          />
          <span>Unused Capacity ({Math.max(0, solar.maxPanelsByRoof - solar.recommendedPanels)} panels)</span>
        </span>
      </div>
    </div>
  );
}
