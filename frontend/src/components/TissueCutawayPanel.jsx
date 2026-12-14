import React from 'react';

const PHOTO_CUTAWAYS = {
  neurology: '/assets/organs/nerve-axon-3d.jpg',
  cardiology: '/assets/organs/cardiac-tissue-3d.jpg',
  pulmonology: '/assets/organs/alveoli-tissue-3d.jpg',
};

/**
 * Renders a unique, anatomically faithful tissue / nerve cutaway visual for every organ system.
 * Uses generated macro 3D studio renders for Neurology, Cardiology, and Pulmonology,
 * and crisp high-detail procedural SVG histology/pathway schematics for Hepatology, Nephrology, GI, and Spine.
 */
const TissueCutawayPanel = ({ systemId, tags = [], footerLabel = '' }) => {
  const photo = PHOTO_CUTAWAYS[systemId];

  return (
    <div className="relative bg-white rounded-[24px] border border-slate-200/70 overflow-hidden shadow-sm h-52">
      {photo ? (
        <img src={photo} alt={`${systemId} microscopic cutaway`} className="w-full h-full object-cover" />
      ) : systemId === 'hepatology' ? (
        <svg viewBox="0 0 320 200" className="w-full h-full bg-gradient-to-br from-[#EEF2F6] to-[#E2E8F0]">
          <defs>
            <linearGradient id="lobGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#f8fafc" />
            </linearGradient>
          </defs>
          {/* Hexagonal Hepatic Lobules */}
          {[
            [110, 100],
            [206, 100],
            [158, 42],
            [158, 158],
          ].map(([cx, cy], idx) => (
            <g key={idx}>
              <polygon
                points={`${cx},${cy - 44} ${cx + 38},${cy - 22} ${cx + 38},${cy + 22} ${cx},${cy + 44} ${cx - 38},${cy + 22} ${cx - 38},${cy - 22}`}
                fill="url(#lobGrad)"
                stroke="#64748b"
                strokeWidth="1.5"
                opacity="0.92"
              />
              {Array.from({ length: 12 }).map((_, r) => {
                const a = (r * Math.PI * 2) / 12;
                return (
                  <line
                    key={r}
                    x1={cx}
                    y1={cy}
                    x2={cx + Math.cos(a) * 32}
                    y2={cy + Math.sin(a) * 32}
                    stroke="#0D9488"
                    strokeWidth="1.1"
                    opacity="0.55"
                  />
                );
              })}
              <circle cx={cx} cy={cy} r="6.5" fill="#1e3a8a" />
              <circle cx={cx + 38} cy={cy - 22} r="4.5" fill="#2563eb" />
              <circle cx={cx + 32} cy={cy - 15} r="3.2" fill="#dc2626" />
              <circle cx={cx + 28} cy={cy - 26} r="2.8" fill="#10b981" />
            </g>
          ))}
        </svg>
      ) : systemId === 'nephrology' ? (
        <svg viewBox="0 0 320 200" className="w-full h-full bg-gradient-to-br from-[#F3F5F8] to-[#FEF3C7]/40">
          {/* Bowman's Capsule & Glomerulus Tuft */}
          <path
            d="M 105 42 C 62 42 48 76 48 100 C 48 128 66 154 108 154 C 138 154 152 132 152 100 C 152 68 135 42 105 42 Z"
            fill="#e0f2fe"
            stroke="#0284c7"
            strokeWidth="2.5"
            opacity="0.7"
          />
          {/* Afferent / Efferent Renal Arterioles */}
          <path d="M 16 82 L 76 82 C 95 82 95 118 118 118 C 132 118 130 90 112 90 C 86 90 82 126 105 126" fill="none" stroke="#dc2626" strokeWidth="5" strokeLinecap="round" />
          <path d="M 88 76 C 122 68 132 112 98 114 C 76 116 74 88 108 74" fill="none" stroke="#2563eb" strokeWidth="3.5" strokeLinecap="round" />
          {/* Proximal Tubule / Loop of Henle */}
          <path
            d="M 152 98 C 180 98 182 54 210 54 C 234 54 234 150 258 150 C 278 150 278 62 302 62"
            fill="none"
            stroke="#d97706"
            strokeWidth="7"
            strokeLinecap="round"
            opacity="0.82"
          />
          <path
            d="M 152 98 C 180 98 182 54 210 54 C 234 54 234 150 258 150 C 278 150 278 62 302 62"
            fill="none"
            stroke="#fef3c7"
            strokeWidth="2.5"
            strokeDasharray="4 4"
          />
        </svg>
      ) : systemId === 'gastroenterology' ? (
        <svg viewBox="0 0 320 200" className="w-full h-full bg-gradient-to-br from-[#FFF7ED] to-[#F3F5F8]">
          {/* Gastric Mucosal Folds (Rugae) */}
          <path
            d="M 0 110 C 30 62 55 122 86 68 C 118 28 136 128 168 62 C 202 28 222 126 256 66 C 282 42 300 96 320 82 L 320 200 L 0 200 Z"
            fill="#fdba74"
            opacity="0.45"
          />
          <path
            d="M 0 110 C 30 62 55 122 86 68 C 118 28 136 128 168 62 C 202 28 222 126 256 66 C 282 42 300 96 320 82"
            fill="none"
            stroke="#ea580c"
            strokeWidth="3"
          />
          {/* Submucosal Vagus / Enteric Nerve Plexus */}
          <path d="M 10 152 Q 80 128 160 152 T 310 144" fill="none" stroke="#0d9488" strokeWidth="2.5" />
          <path d="M 10 172 Q 95 148 180 170 T 310 162" fill="none" stroke="#0284c7" strokeWidth="2" />
          {[42, 94, 152, 210, 268].map((x, i) => (
            <g key={x}>
              <circle cx={x} cy={i % 2 === 0 ? 142 : 158} r="4.5" fill="#0d9488" stroke="#fff" strokeWidth="1.5" />
              <line x1={x} y1={i % 2 === 0 ? 142 : 158} x2={x + 6} y2={92} stroke="#0d9488" strokeWidth="1.2" strokeDasharray="2 2" />
            </g>
          ))}
        </svg>
      ) : (
        <svg viewBox="0 0 320 200" className="w-full h-full bg-gradient-to-br from-[#F1F5F9] to-[#E0F2FE]">
          {/* Spinal Cord + Intervertebral Disc + Dorsal Root Ganglia */}
          <ellipse cx="160" cy="84" rx="56" ry="30" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
          <ellipse cx="160" cy="84" rx="34" ry="17" fill="#38bdf8" opacity="0.55" />
          <ellipse cx="160" cy="128" rx="22" ry="16" fill="#0f2958" opacity="0.9" />
          <path d="M 142 128 C 110 128 84 106 50 100 C 28 96 14 114 0 118" fill="none" stroke="#0d9488" strokeWidth="4" strokeLinecap="round" />
          <path d="M 178 128 C 210 128 236 106 270 100 C 292 96 306 114 320 118" fill="none" stroke="#0d9488" strokeWidth="4" strokeLinecap="round" />
          <path d="M 145 138 C 102 152 62 162 10 180" fill="none" stroke="#0066ff" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M 175 138 C 218 152 258 162 310 180" fill="none" stroke="#0066ff" strokeWidth="3.5" strokeLinecap="round" />
          {/* DRG Nodes */}
          <circle cx="96" cy="115" r="7" fill="#38bdf8" stroke="#0f2958" strokeWidth="2" />
          <circle cx="224" cy="115" r="7" fill="#38bdf8" stroke="#0f2958" strokeWidth="2" />
        </svg>
      )}

      {/* Callout metric pills */}
      {tags.map((tag, i) => (
        <span
          key={tag.label}
          className={`absolute ${i === 0 ? 'top-3 left-3' : 'top-3 right-3'} px-2.5 py-1 rounded-full text-[10px] font-bold shadow-md ${tag.color}`}
        >
          {tag.label}
        </span>
      ))}
      {footerLabel && (
        <div className="absolute bottom-2 inset-x-2 bg-white/92 backdrop-blur-md rounded-xl px-3 py-1.5 text-[10px] font-semibold text-slate-800 truncate border border-slate-200/70">
          {footerLabel}
        </div>
      )}
    </div>
  );
};

export default TissueCutawayPanel;
