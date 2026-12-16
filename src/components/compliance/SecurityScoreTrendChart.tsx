import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import { TrendingUp, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { generateSecurityScoreHistory } from '../../utils/scannerAuditExport.ts';

interface SecurityScoreTrendChartProps {
  liveSecurityScore?: number;
}

export const SecurityScoreTrendChart: React.FC<SecurityScoreTrendChartProps> = ({
  liveSecurityScore,
}) => {
  const data = useMemo(
    () => generateSecurityScoreHistory(liveSecurityScore),
    [liveSecurityScore]
  );

  const startScore = data[0]?.securityScore ?? 74.2;
  const endScore = data[data.length - 1]?.securityScore ?? 99.08;
  const netDelta = Number((endScore - startScore).toFixed(2));
  const openVulnsEnd = data[data.length - 1]?.openVulnerabilities ?? 5;

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4 font-sans shadow-xl">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <TrendingUp size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg font-bold text-white tracking-tight">
                30-Day Security Score &amp; Policy Remediation Trend
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">
                {netDelta >= 0 ? `+${netDelta}%` : `${netDelta}%`} (30D NET)
              </span>
            </div>
            <p className="text-xs text-gray-400 font-mono mt-0.5">
              Rolling 30-day OSCAL 1.1.2 control posture and OPA-Rego IaC compliance improvement trajectory.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
          <div className="px-3 py-1.5 rounded-lg bg-gray-950 border border-gray-800">
            <span className="text-[10px] text-gray-400 block">CURRENT SCORE</span>
            <span className="text-sm font-bold text-emerald-400">{endScore}%</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-gray-950 border border-gray-800">
            <span className="text-[10px] text-gray-400 block">OPEN VULNS</span>
            <span className="text-sm font-bold text-cyan-300">{openVulnsEnd}</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-gray-950 border border-gray-800 flex items-center gap-1.5">
            <ShieldCheck size={14} className="text-indigo-400" />
            <span className="text-gray-300">Floor: 90.0%</span>
          </div>
        </div>
      </div>

      <div className="h-64 w-full bg-black/50 border border-gray-800 rounded-xl p-3">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 20, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
            <XAxis
              dataKey="dayLabel"
              stroke="#6b7280"
              interval={4}
              tick={{ fill: '#9ca3af', fontSize: 10, fontFamily: 'monospace' }}
            />
            <YAxis
              domain={[60, 100]}
              stroke="#6b7280"
              tickFormatter={(v: number) => `${v}%`}
              tick={{ fill: '#9ca3af', fontSize: 10, fontFamily: 'monospace' }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#030712',
                borderColor: '#374151',
                borderRadius: '0.75rem',
                fontSize: '11px',
                fontFamily: 'monospace',
              }}
              formatter={(value, name) => [`${value ?? ''}%`, String(name ?? '')]}
              labelFormatter={(label, payload) => {
                const item = (payload?.[0] as { payload?: { date?: string; milestone?: string; openVulnerabilities?: number } } | undefined)?.payload;
                const base = `${String(label ?? '')} (${item?.date ?? ''}) • Open Findings: ${item?.openVulnerabilities ?? 0}`;
                return item?.milestone ? `${base} — ${item.milestone}` : base;
              }}
            />
            <Legend wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace', paddingTop: '6px' }} />
            <ReferenceLine
              y={90}
              stroke="#f59e0b"
              strokeDasharray="4 4"
              label={{
                value: 'Statutory Floor (90%)',
                fill: '#f59e0b',
                fontSize: 9,
                position: 'insideBottomRight',
              }}
            />
            <Line
              type="monotone"
              dataKey="securityScore"
              name="OSCAL Security Score (%)"
              stroke="#10b981"
              strokeWidth={2.5}
              dot={{ r: 2.5, fill: '#34d399', strokeWidth: 0 }}
              activeDot={{ r: 5, fill: '#10b981', stroke: '#ffffff', strokeWidth: 1.5 }}
            />
            <Line
              type="monotone"
              dataKey="opaPassRate"
              name="OPA-Rego IaC Gate (%)"
              stroke="#06b6d4"
              strokeWidth={2}
              strokeDasharray="4 2"
              dot={false}
              activeDot={{ r: 4, fill: '#22d3ee' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-gray-400">
        <span className="flex items-center gap-1.5">
          <CheckCircle2 size={13} className="text-emerald-400" />
          <span>Key Milestones: Day 6 ML-DSA-65 Gate • Day 16 OPA 6/6 Enforcement • Day 28 GIEN-ZTAI-02 94% Closure</span>
        </span>
        <span className="text-gray-400">Metric Baseline: 542 Continuous Controls</span>
      </div>
    </div>
  );
};
