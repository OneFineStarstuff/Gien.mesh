import React, { useEffect, useState } from 'react';
import { motion, useSpring } from 'framer-motion';
import { Gauge, GitCompare, Zap } from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { RiskIndexItem } from '../../types/index.ts';

interface DialDescriptor {
  id: string;
  symbol: string;
  label: string;
  ceiling: number;
  maxScale: number;
  decimals: number;
  accentColor: string;
}

const DIAL_DESCRIPTORS: DialDescriptor[] = [
  {
    id: 's_sys',
    symbol: 'S_sys',
    label: 'Composite Systemic Risk',
    ceiling: 0.35,
    maxScale: 0.6,
    decimals: 3,
    accentColor: '#818cf8',
  },
  {
    id: 'g_sri',
    symbol: 'G-SRI',
    label: 'Global Systemic Risk',
    ceiling: 0.4,
    maxScale: 0.7,
    decimals: 3,
    accentColor: '#22d3ee',
  },
  {
    id: 'p_doom',
    symbol: 'p(doom)',
    label: 'Existential Tail Hazard',
    ceiling: 0.001,
    maxScale: 0.002,
    decimals: 6,
    accentColor: '#fb7185',
  },
  {
    id: 'delta_drift',
    symbol: 'Δ_drift',
    label: 'Agent Alignment Drift',
    ceiling: 0.05,
    maxScale: 0.1,
    decimals: 3,
    accentColor: '#f59e0b',
  },
];

const RADIUS = 46;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const ARC_FRACTION = 0.75; // 270-degree instrument sweep
const ARC_LENGTH = CIRCUMFERENCE * ARC_FRACTION;

interface SpringTelemetryDialProps {
  descriptor: DialDescriptor;
  item?: RiskIndexItem;
}

const SpringTelemetryDial: React.FC<SpringTelemetryDialProps> = ({ descriptor, item }) => {
  const value = item?.value ?? 0;
  const ceiling = item?.threshold ?? descriptor.ceiling;
  const maxScale = Math.max(descriptor.maxScale, ceiling * 1.45, value * 1.05);
  const ratio = Math.max(0, Math.min(1, value / maxScale));
  const thresholdRatio = Math.max(0, Math.min(1, ceiling / maxScale));
  const isBreach = value > ceiling;
  const isElevated = !isBreach && value >= ceiling * 0.8;

  const strokeColor = isBreach
    ? '#ef4444'
    : isElevated
    ? '#f59e0b'
    : descriptor.accentColor;

  // Framer Motion spring physics for smooth arc & numeric interpolation on incoming ticks
  const ratioSpring = useSpring(ratio, {
    stiffness: 120,
    damping: 18,
    mass: 0.85,
  });
  const valueSpring = useSpring(value, {
    stiffness: 130,
    damping: 20,
    mass: 0.8,
  });

  const [animatedRatio, setAnimatedRatio] = useState(ratio);
  const [animatedValue, setAnimatedValue] = useState(value);

  useEffect(() => {
    ratioSpring.set(ratio);
  }, [ratio, ratioSpring]);

  useEffect(() => {
    valueSpring.set(value);
  }, [value, valueSpring]);

  useEffect(() => {
    const unsubRatio = ratioSpring.on('change', v => {
      if (Number.isFinite(v)) setAnimatedRatio(Math.max(0, Math.min(1, v)));
    });
    const unsubVal = valueSpring.on('change', v => {
      if (Number.isFinite(v)) setAnimatedValue(Math.max(0, v));
    });
    return () => {
      unsubRatio();
      unsubVal();
    };
  }, [ratioSpring, valueSpring]);

  const activeDash = animatedRatio * ARC_LENGTH;
  const dashOffset = ARC_LENGTH - activeDash;

  // Threshold notch coordinates along 270° sweep (starts at 135° in SVG coords)
  const thresholdAngleDeg = 135 + thresholdRatio * 270;
  const thresholdAngleRad = (thresholdAngleDeg * Math.PI) / 180;
  const notchInner = RADIUS - 6;
  const notchOuter = RADIUS + 6;
  const cx = 62;
  const cy = 58;
  const tx1 = cx + notchInner * Math.cos(thresholdAngleRad);
  const ty1 = cy + notchInner * Math.sin(thresholdAngleRad);
  const tx2 = cx + notchOuter * Math.cos(thresholdAngleRad);
  const ty2 = cy + notchOuter * Math.sin(thresholdAngleRad);

  const headroomPct = (((ceiling - value) / ceiling) * 100).toFixed(1);
  const isHighPrecision = descriptor.decimals >= 5;

  return (
    <motion.div
      data-testid={`spring-dial-${descriptor.id}`}
      animate={{ scale: isBreach ? [1, 1.018, 1] : 1 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className={`p-3.5 rounded-xl bg-gray-950 border flex flex-col items-center justify-between gap-2 ${
        isBreach
          ? 'border-red-500/50 bg-red-950/15'
          : isElevated
          ? 'border-amber-500/40'
          : 'border-gray-800'
      }`}
    >
      <div className="w-full flex items-center justify-between text-[11px] font-mono">
        <span className="font-bold text-white">{descriptor.symbol}</span>
        <span
          className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
            isBreach
              ? 'bg-red-500/20 text-red-300 border-red-500/40'
              : isElevated
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
              : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
          }`}
        >
          {isBreach ? 'BREACH' : isElevated ? 'ELEVATED' : 'NOMINAL'}
        </span>
      </div>

      <div className="relative w-32 h-[108px] flex items-center justify-center">
        <svg
          width="124"
          height="108"
          viewBox="0 0 124 108"
          role="img"
          aria-label={`${descriptor.symbol} telemetry dial: ${value.toFixed(descriptor.decimals)} against ceiling ${ceiling.toFixed(descriptor.decimals)}`}
        >
          {/* Background 270° Arc */}
          <circle
            cx={cx}
            cy={cy}
            r={RADIUS}
            fill="none"
            stroke="#1f2937"
            strokeWidth="8"
            strokeDasharray={`${ARC_LENGTH} ${CIRCUMFERENCE}`}
            strokeLinecap="round"
            transform={`rotate(135 ${cx} ${cy})`}
          />
          {/* Spring-Interpolated Active Arc */}
          <motion.circle
            cx={cx}
            cy={cy}
            r={RADIUS}
            fill="none"
            stroke={strokeColor}
            strokeWidth="8"
            strokeDasharray={`${ARC_LENGTH} ${CIRCUMFERENCE}`}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            transform={`rotate(135 ${cx} ${cy})`}
          />
          {/* Statutory Ceiling Marker Tick */}
          <line
            x1={tx1}
            y1={ty1}
            x2={tx2}
            y2={ty2}
            stroke="#f87171"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center pt-2 px-3">
          <span
            data-testid={`spring-dial-value-${descriptor.id}`}
            className={`${
              isHighPrecision ? 'text-[13px]' : 'text-base'
            } font-extrabold font-mono text-white tabular-nums tracking-tight leading-tight`}
          >
            {animatedValue.toFixed(descriptor.decimals)}
          </span>
          <span className="text-[9.5px] font-mono text-gray-400 tabular-nums mt-0.5">
            ≤ {ceiling.toFixed(isHighPrecision ? 4 : descriptor.decimals)}
          </span>
        </div>
      </div>

      <div className="w-full flex items-center justify-between text-[10px] font-mono text-gray-400 border-t border-gray-800/80 pt-1.5 tabular-nums">
        <span className="truncate">{descriptor.label}</span>
        <span className={isBreach ? 'text-red-400 font-bold' : 'text-emerald-400'}>
          {Number(headroomPct) >= 0 ? `+${headroomPct}%` : `${headroomPct}%`}
        </span>
      </div>
    </motion.div>
  );
};

export const TelemetrySpringDials: React.FC = () => {
  const {
    liveRiskIndices,
    lastTickTimestamp,
    triggerSystemShock,
    setRegressionModalOpen,
  } = useGovernance();

  return (
    <section
      aria-label="Spring-Animated Telemetry Dials"
      data-testid="telemetry-spring-dials"
      className="bg-gray-900/95 border border-gray-800 rounded-2xl p-4 sm:p-5 space-y-4 font-sans"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
            <Gauge size={18} />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-white tracking-tight">
              Live Telemetry Spring Dials
            </h3>
            <p className="text-xs font-mono text-gray-400 mt-0.5 tabular-nums">
              Spring-damped radial instrumentation · Last sample: {lastTickTimestamp}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="open-regression-modal-btn"
            onClick={() => setRegressionModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-200 border border-indigo-500/45 text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <GitCompare size={13} className="text-indigo-300" />
            <span>Compare &amp; Regression</span>
          </button>

          <button
            type="button"
            data-testid="dials-trigger-shock-btn"
            onClick={triggerSystemShock}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600/15 hover:bg-red-600/30 text-red-200 border border-red-500/40 text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0"
            title="Inject synthetic systemic shock to verify spring dial and alert response"
          >
            <Zap size={13} className="text-red-400" />
            <span>Simulate Shock</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {DIAL_DESCRIPTORS.map(desc => {
          const item = liveRiskIndices.find(i => i.id === desc.id);
          return <SpringTelemetryDial key={desc.id} descriptor={desc} item={item} />;
        })}
      </div>
    </section>
  );
};
