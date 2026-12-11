'use client';

import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell
} from 'recharts';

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
  return (
    <div className="w-full h-[230px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          barGap={6}
          barCategoryGap="28%"
          margin={{ top: 10, right: 8, left: -18, bottom: 0 }}
        >
          <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#F1F5F9" />
          <XAxis
            dataKey="month"
            axisLine={{ stroke: '#E2E8F0' }}
            tickLine={false}
            dy={6}
            tick={{ fill: '#64748B', fontSize: 11, fontWeight: 500 }}
          />
          <YAxis
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#94A3B8', fontSize: 11, fontWeight: 500 }}
          />
          <Tooltip
            cursor={{ fill: '#F8FAFC', radius: 8 }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const pVal = Number(payload[0]?.value ?? 0);
              const sVal = Number(payload[1]?.value ?? 0);
              return (
                <div
                  className={`bg-white/95 backdrop-blur-xs border ${tooltipBgBorder} rounded-2xl px-3.5 py-2.5 shadow-lg text-xs space-y-1.5 min-w-[130px]`}
                >
                  <p className="font-bold text-slate-900 border-b border-slate-100 pb-1">
                    {label}
                  </p>
                  <div className="flex items-center justify-between gap-4">
                    <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: primaryColor }}
                      />
                      {primaryLabel}
                    </span>
                    <span className="font-bold text-slate-900">{pVal}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: secondaryColor }}
                      />
                      {secondaryLabel}
                    </span>
                    <span className="font-bold text-slate-900">{sVal}</span>
                  </div>
                </div>
              );
            }}
          />
          <Bar
            dataKey="primary"
            name={primaryLabel}
            fill={primaryColor}
            radius={[6, 6, 0, 0]}
            maxBarSize={22}
            animationDuration={450}
          />
          <Bar
            dataKey="secondary"
            name={secondaryLabel}
            fill={secondaryColor}
            radius={[6, 6, 0, 0]}
            maxBarSize={22}
            animationDuration={450}
          />
        </BarChart>
      </ResponsiveContainer>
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
  const sum = segments.reduce((acc, s) => acc + s.value, 0) || 1;

  return (
    <div className="relative w-[164px] h-[164px] shrink-0">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={segments}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={50}
            outerRadius={72}
            paddingAngle={segments.length > 1 ? 3 : 0}
            cornerRadius={6}
            stroke="none"
            animationDuration={450}
          >
            {segments.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const item = payload[0];
              const val = Number(item.value ?? 0);
              const pct = Math.round((val / sum) * 100);
              return (
                <div className="bg-white/95 backdrop-blur-xs border border-slate-200 rounded-xl px-3 py-1.5 shadow-lg text-xs font-semibold text-slate-800 whitespace-nowrap">
                  <span>{item.name}: </span>
                  <span className="font-extrabold text-slate-900">{val}</span>
                  <span className="text-slate-400 ml-1">({pct}%)</span>
                </div>
              );
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="text-[10px] font-medium text-slate-400">{totalLabel}</span>
        <span className="text-xl font-extrabold text-slate-900 leading-tight">
          {totalValue}
        </span>
      </div>
    </div>
  );
};
