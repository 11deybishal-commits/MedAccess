import React from 'react';

/**
 * BioSync Segmented Radial Arc Gauge (Image 3 top-right)
 */
export const SegmentedRadialGauge = ({ value = 22, label = 'Risk Index' }) => {
  const totalTicks = 39;
  const cx = 140;
  const cy = 128;
  const rInner = 78;
  const rOuter = 114;

  const getColor = (ratio) => {
    if (ratio < 0.28) return '#ef4444';
    if (ratio < 0.45) return '#eab308';
    if (ratio < 0.65) return '#22c55e';
    if (ratio < 0.8) return '#eab308';
    return '#ef4444';
  };

  const activeCenter = Math.round(totalTicks * 0.5);

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg viewBox="0 0 280 148" className="w-full max-w-[280px] overflow-visible">
        {Array.from({ length: totalTicks }).map((_, i) => {
          const ratio = i / (totalTicks - 1);
          const angle = Math.PI + ratio * Math.PI;
          const isHighlight = i === activeCenter;
          const outer = isHighlight ? rOuter + 12 : rOuter;
          const x1 = cx + Math.cos(angle) * rInner;
          const y1 = cy + Math.sin(angle) * rInner;
          const x2 = cx + Math.cos(angle) * outer;
          const y2 = cy + Math.sin(angle) * outer;
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={isHighlight ? '#86efac' : getColor(ratio)}
              strokeWidth={isHighlight ? 3.5 : 3}
              strokeLinecap="round"
              opacity={isHighlight ? 1 : 0.88}
            />
          );
        })}
        <text
          x={cx}
          y={cy - 10}
          textAnchor="middle"
          fill="#ffffff"
          fontSize="30"
          fontWeight="600"
          className="font-headline tabular-nums"
        >
          {value}
        </text>
        <text
          x={cx}
          y={cy + 10}
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="10"
          letterSpacing="1.2"
        >
          {label.toUpperCase()}
        </text>
      </svg>
    </div>
  );
};

/**
 * HOSPITY Quadrant Bubble Progression Plot (Image 4 top-right card)
 */
export const ScatterProgressionChart = ({ points = [] }) => {
  return (
    <div className="relative w-full h-44 flex items-center justify-center">
      <svg viewBox="0 0 220 180" className="w-full h-full">
        <defs>
          <radialGradient id="sphereGlow" cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="45%" stopColor="#93c5fd" />
            <stop offset="100%" stopColor="#3b82f6" />
          </radialGradient>
          <radialGradient id="sphereDark" cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="55%" stopColor="#0f2958" />
            <stop offset="100%" stopColor="#061433" />
          </radialGradient>
          <radialGradient id="sphereLight" cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#eff6ff" />
            <stop offset="100%" stopColor="#bfdbfe" />
          </radialGradient>
        </defs>

        {/* Subtle grid */}
        {[-60, -30, 30, 60].map((d) => (
          <React.Fragment key={d}>
            <line x1={110 + d} y1={24} x2={110 + d} y2={156} stroke="#f1f5f9" strokeWidth="1" />
            <line x1={38} y1={90 + d * 0.85} x2={182} y2={90 + d * 0.85} stroke="#f1f5f9" strokeWidth="1" />
          </React.Fragment>
        ))}

        {/* Axes */}
        <line x1="36" y1="90" x2="184" y2="90" stroke="#94a3b8" strokeWidth="1.2" />
        <line x1="110" y1="22" x2="110" y2="158" stroke="#94a3b8" strokeWidth="1.2" />

        <text x="110" y="15" textAnchor="middle" fill="#64748b" fontSize="10" fontWeight="600">0.6</text>
        <text x="20" y="93" textAnchor="middle" fill="#64748b" fontSize="10" fontWeight="600">-0.3</text>
        <text x="200" y="93" textAnchor="middle" fill="#64748b" fontSize="10" fontWeight="600">+0.1</text>

        {points.map((pt, idx) => {
          const px = 110 + pt.x * 200;
          const py = 90 - pt.y * 160;
          const fill =
            pt.tone === 'dark'
              ? 'url(#sphereDark)'
              : pt.tone === 'light'
              ? 'url(#sphereLight)'
              : 'url(#sphereGlow)';
          return <circle key={idx} cx={px} cy={py} r={pt.r} fill={fill} opacity="0.95" />;
        })}
      </svg>
    </div>
  );
};

/**
 * HOSPITY 6-Axis Biomarker Radar Chart (Image 4 middle-right)
 */
export const BiomarkerRadarChart = ({ axes = [] }) => {
  const cx = 90;
  const cy = 80;
  const maxR = 46;
  const count = axes.length || 6;

  const pointAt = (i, ratio) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
    return [cx + Math.cos(angle) * maxR * ratio, cy + Math.sin(angle) * maxR * ratio];
  };

  const polyPoints = axes.map((a, i) => pointAt(i, a.value).join(',')).join(' ');

  return (
    <svg viewBox="0 0 180 160" className="w-full h-36">
      {[0.35, 0.68, 1].map((ring) => (
        <polygon
          key={ring}
          points={Array.from({ length: count })
            .map((_, i) => pointAt(i, ring).join(','))
            .join(' ')}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="1"
        />
      ))}
      {axes.map((a, i) => {
        const [x, y] = pointAt(i, 1);
        const [lx, ly] = pointAt(i, 1.32);
        return (
          <g key={a.label}>
            <line x1={cx} y1={cy} x2={x} y2={y} stroke="#e2e8f0" strokeWidth="1" />
            <text
              x={lx}
              y={ly + 3}
              textAnchor="middle"
              fill="#64748b"
              fontSize="8.5"
              fontWeight="600"
            >
              {a.label}
            </text>
          </g>
        );
      })}
      <polygon
        points={polyPoints}
        fill="rgba(59, 130, 246, 0.25)"
        stroke="#2563eb"
        strokeWidth="1.8"
      />
    </svg>
  );
};

/**
 * HOSPITY 93% AI ANALYZER Radial Ring (Image 4)
 */
export const CircularAnalyzerRing = ({ score = 93, label = 'AI ANALYZER' }) => {
  const r = 40;
  const c = 2 * Math.PI * r;
  const offset = c - (score / 100) * c;
  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative w-24 h-24 flex items-center justify-center">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          <defs>
            <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0F2958" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r={r} fill="none" stroke="#e2e8f0" strokeWidth="7" />
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="url(#ringGrad)"
            strokeWidth="7"
            strokeDasharray={c}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <span className="absolute text-xl font-bold text-slate-900 font-headline tabular-nums">
          {score}%
        </span>
      </div>
      <span className="mt-2 text-[11px] font-bold tracking-widest text-slate-600 uppercase">
        {label}
      </span>
    </div>
  );
};

/**
 * BioSync Hemisphere Barcode Symmetry Chart (Image 3)
 */
export const HemisphereSymmetryChart = () => {
  const bars = [
    22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22,
    22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22,
  ];
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-[3px] pt-2">
        {bars.map((_, idx) => (
          <React.Fragment key={idx}>
            {idx === 15 && <div className="w-[2px] h-8 bg-slate-300 mx-0.5" />}
            <div
              className="flex-1 h-6 rounded-[2px]"
              style={{
                background:
                  idx === 14 || idx === 15
                    ? 'linear-gradient(to bottom, #fdba74, #fb923c)'
                    : 'linear-gradient(to bottom, #ea580c, #f97316)',
                opacity: 0.72 + (idx % 3) * 0.1,
              }}
            />
          </React.Fragment>
        ))}
      </div>
      <div className="flex justify-between text-[11px] text-slate-400 font-medium pt-1">
        <span>Left Hemisphere</span>
        <span>Right Hemisphere</span>
      </div>
    </div>
  );
};

/**
 * BioSync Neural Activity Sparkline with Tooltip Pill (Image 3)
 */
export const NeuralActivitySparkline = () => {
  return (
    <div className="relative pt-3">
      <div className="absolute right-[18%] top-0 bg-[#111315] text-white rounded-lg px-2.5 py-1 text-center shadow-md">
        <div className="text-[11px] font-bold leading-none tabular-nums">81</div>
        <div className="text-[9px] text-slate-300">Mar 24</div>
      </div>
      <svg viewBox="0 0 260 66" className="w-full h-16 overflow-visible">
        <defs>
          <linearGradient id="areaEmerald" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <path
          d="M 0 38 Q 25 32 45 36 T 95 31 T 145 35 T 195 27 T 230 33 L 260 31 L 260 64 L 0 64 Z"
          fill="url(#areaEmerald)"
        />
        <path
          d="M 0 38 Q 25 32 45 36 T 95 31 T 145 35 T 195 27 T 230 33 L 260 31"
          fill="none"
          stroke="#10b981"
          strokeWidth="2"
        />
        <line x1="205" y1="10" x2="205" y2="62" stroke="#10b981" strokeDasharray="2 2" strokeWidth="1" />
        <circle cx="205" cy="28" r="3.5" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
      </svg>
      <div className="flex justify-between text-[10px] text-slate-400 tabular-nums mt-1">
        {[1, 5, 9, 13, 17, 21, 23, 25, 27].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
    </div>
  );
};
