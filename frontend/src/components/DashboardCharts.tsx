'use client';

import React, { useState } from 'react';

export interface MonthlyFlowDatum {
  month: string;
  primary: number;
  secondary: number;
}

interface ActivityBarChartProps {
  data: MonthlyFlowDatum[];
  primaryColor: string;
  secondaryColor: string;
  primaryLabel: string;
  secondaryLabel: string;
  tooltipBgBorder?: string;
}

export const ActivityBarChart: React.FC<ActivityBarChartProps> = ({
  data,
  primaryColor,
  secondaryColor,
  primaryLabel,
  secondaryLabel,
  tooltipBgBorder = 'border-slate-200'
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxVal = Math.max(
    4,
    ...data.map((d) => Math.max(d.primary, d.secondary))
  );
  const yTicks = [maxVal, Math.ceil(maxVal * 0.66), Math.ceil(maxVal * 0.33), 0];

  return (
    <div className="relative w-full h-[220px] flex flex-col justify-end select-none">
      {/* Gridlines + Y-axis labels */}
      <div className="relative flex-1 flex">
        <div className="flex flex-col justify-between pr-3 pb-6 text-[11px] font-medium text-slate-400 text-right w-8 shrink-0">
          {yTicks.map((t, i) => (
            <span key={i} className="leading-none">
              {t}
            </span>
          ))}
        </div>

        {/* Plot Area */}
        <div className="relative flex-1 flex flex-col justify-between pb-6">
          {/* Dashed Horizontal Gridlines */}
          <div className="absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between pointer-events-none">
            {yTicks.map((_, i) => (
              <div
                key={i}
                className="w-full border-b border-dashed border-slate-100"
              />
            ))}
          </div>

          {/* Bars */}
          <div className="relative z-10 flex-1 flex items-end justify-between gap-2 sm:gap-4 px-2">
            {data.map((item, idx) => {
              const primaryPct = Math.round((item.primary / maxVal) * 100);
              const secondaryPct = Math.round((item.secondary / maxVal) * 100);
              const isHovered = hoveredIdx === idx;

              return (
                <div
                  key={item.month}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="relative flex-1 h-full flex items-end justify-center gap-1.5 group cursor-pointer"
                >
                  {/* Floating Tooltip Pill */}
                  {isHovered && (
                    <div
                      className={`absolute -top-3 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap bg-white border ${tooltipBgBorder} rounded-full px-3 py-1 shadow-md text-[11px] font-bold text-slate-800 flex items-center gap-2 pointer-events-none`}
                    >
                      <span style={{ color: primaryColor }}>
                        {item.primary} {primaryLabel}
                      </span>
                      <span className="text-slate-300">•</span>
                      <span className="text-slate-500">
                        {item.secondary} {secondaryLabel}
                      </span>
                    </div>
                  )}

                  {/* Primary Bar */}
                  <div
                    className="w-3 sm:w-4 rounded-full transition-all duration-300"
                    style={{
                      height: `${Math.max(primaryPct, item.primary > 0 ? 10 : 4)}%`,
                      backgroundColor: primaryColor,
                      opacity: hoveredIdx === null || isHovered ? 1 : 0.65
                    }}
                  />

                  {/* Secondary Bar */}
                  <div
                    className="w-3 sm:w-4 rounded-full transition-all duration-300"
                    style={{
                      height: `${Math.max(secondaryPct, item.secondary > 0 ? 10 : 4)}%`,
                      backgroundColor: secondaryColor,
                      opacity: hoveredIdx === null || isHovered ? 1 : 0.65
                    }}
                  />
                </div>
              );
            })}
          </div>

          {/* X-axis Month Labels */}
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-2">
            {data.map((item, idx) => (
              <span
                key={item.month}
                className={`flex-1 text-center text-[11px] font-medium transition-colors ${
                  hoveredIdx === idx ? 'text-slate-900 font-bold' : 'text-slate-400'
                }`}
              >
                {item.month}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export interface DonutSegment {
  name: string;
  value: number;
  color: string;
}

interface BreakdownDonutChartProps {
  segments: DonutSegment[];
  totalLabel: string;
  totalValue: number;
}

export const BreakdownDonutChart: React.FC<BreakdownDonutChartProps> = ({
  segments,
  totalLabel,
  totalValue
}) => {
  const size = 154;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const total = segments.reduce((acc, s) => acc + s.value, 0) || 1;
  const gap = segments.length > 1 ? 10 : 0;

  let cumulativeOffset = 0;

  return (
    <div className="relative w-[154px] h-[154px] shrink-0">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#F1F5F9"
          strokeWidth={strokeWidth}
        />
        {segments.map((seg) => {
          const rawLen = (seg.value / total) * circumference;
          const dashLen = Math.max(0, rawLen - gap);
          const dashOffset = -cumulativeOffset;
          cumulativeOffset += rawLen;

          return (
            <circle
              key={seg.name}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${dashLen} ${circumference}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              className="transition-all duration-500"
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="text-[10px] font-medium text-slate-400">{totalLabel}</span>
        <span className="text-xl font-extrabold text-slate-900 leading-tight">
          {totalValue}
        </span>
      </div>
    </div>
  );
};
