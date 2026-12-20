import { DEMO_PROJECT, type ComponentId } from '../data/demoProject';

interface KitchenPlanExtractProps {
  highlightId?: ComponentId | null;
  compact?: boolean;
}

const SCALE = 80;
const OX = 64;
const OY = 330;
const W = DEMO_PROJECT.room.widthM * SCALE; // 336
const D = DEMO_PROJECT.room.depthM * SCALE; // 288

const toX = (rx: number) => OX + rx * SCALE;
const toY = (rz: number) => OY - rz * SCALE;

export function KitchenPlanExtract({ highlightId = null, compact = false }: KitchenPlanExtractProps) {
  return (
    <svg
      viewBox="0 0 470 370"
      className={`block w-full h-auto bg-[#FCFCFA] border border-[#E2E0D8] rounded ${compact ? 'max-h-[220px]' : ''}`}
      role="img"
      aria-label="Sample drawing extract MEP-K204 showing E-03, P-02, and H-01"
    >
      {/* Subtle 0.6 m grid */}
      <g stroke="#ECEBE5" strokeWidth="0.7">
        {Array.from({ length: 8 }).map((_, i) => (
          <line key={`gx-${i}`} x1={toX(i * 0.6)} y1={toY(3.6)} x2={toX(i * 0.6)} y2={toY(0)} />
        ))}
        {Array.from({ length: 7 }).map((_, i) => (
          <line key={`gy-${i}`} x1={toX(0)} y1={toY(i * 0.6)} x2={toX(4.2)} y2={toY(i * 0.6)} />
        ))}
      </g>

      {/* North counter run */}
      <rect
        x={toX(0.15)}
        y={toY(3.6)}
        width={3.9 * SCALE}
        height={0.62 * SCALE}
        fill="#F2F1EC"
        stroke="#64748B"
        strokeWidth="1"
      />
      {/* Sink */}
      <rect x={toX(0.9)} y={toY(3.49)} width={0.6 * SCALE} height={0.4 * SCALE} rx="3" fill="#FFFFFF" stroke="#475569" strokeWidth="1" />
      <circle cx={toX(1.2)} cy={toY(3.54)} r="2.8" fill="none" stroke="#475569" strokeWidth="1" />
      {/* Hob */}
      <rect x={toX(2.33)} y={toY(3.5)} width={0.64 * SCALE} height={0.42 * SCALE} rx="2" fill="#FFFFFF" stroke="#475569" strokeWidth="1" />
      <circle cx={toX(2.49)} cy={toY(3.37)} r="5.5" fill="none" stroke="#475569" strokeWidth="0.9" />
      <circle cx={toX(2.81)} cy={toY(3.37)} r="4.5" fill="none" stroke="#475569" strokeWidth="0.9" />
      <circle cx={toX(2.49)} cy={toY(3.19)} r="4.5" fill="none" stroke="#475569" strokeWidth="0.9" />
      <circle cx={toX(2.81)} cy={toY(3.19)} r="5.5" fill="none" stroke="#475569" strokeWidth="0.9" />

      {/* Walls */}
      <g fill="#64748B" stroke="#334155" strokeWidth="0.9">
        <rect x={OX - 11} y={toY(3.6) - 11} width={W + 22} height={11} />
        <rect x={OX - 11} y={toY(3.6)} width={11} height={D + 11} />
        <rect x={toX(4.2)} y={toY(3.6)} width={11} height={1.75 * SCALE} />
        <rect x={toX(4.2)} y={toY(0.55)} width={11} height={0.55 * SCALE + 11} />
        <rect x={toX(0)} y={toY(0)} width={0.55 * SCALE} height={11} />
        <rect x={toX(1.55)} y={toY(0)} width={2.65 * SCALE} height={11} />
      </g>

      {/* East window */}
      <rect x={toX(4.2) + 1.5} y={toY(1.85)} width={8} height={1.3 * SCALE} fill="#E0F2FE" stroke="#475569" strokeWidth="0.9" />

      {/* South entry door swing */}
      <g stroke="#475569" strokeWidth="0.9" fill="none">
        <line x1={toX(0.55)} y1={toY(0)} x2={toX(0.55)} y2={toY(1.0)} strokeWidth="1.6" />
        <path d={`M ${toX(0.55)} ${toY(1.0)} A ${SCALE} ${SCALE} 0 0 1 ${toX(1.55)} ${toY(0)}`} strokeDasharray="3 3" />
      </g>

      {/* Origin */}
      <circle cx={toX(0)} cy={toY(0)} r="3.5" fill="#0E7490" />
      <text x={toX(0) + 7} y={toY(0) - 7} fontFamily="IBM Plex Mono, monospace" fontSize="8" fill="#334155">
        SW (0,0,0)
      </text>

      {/* Outer dimensions */}
      <g fontFamily="IBM Plex Mono, monospace" fontSize="9" fill="#475569">
        <text x={toX(2.1)} y={toY(3.6) - 18} textAnchor="middle">
          4.20 m (X east)
        </text>
        <text
          x={OX - 26}
          y={toY(1.8)}
          textAnchor="middle"
          transform={`rotate(-90 ${OX - 26} ${toY(1.8)})`}
        >
          3.60 m (Z north)
        </text>
      </g>

      {/* E-03 planned + observed */}
      <g opacity={!highlightId || highlightId === 'E-03' ? 1 : 0.38}>
        <rect x={toX(3.35) - 7} y={toY(3.6) + 2} width={14} height={8} fill="#ECFEFF" stroke="#0E7490" strokeWidth="1.4" />
        <rect x={toX(3.53) - 7} y={toY(3.6) + 2} width={14} height={8} fill="#D97706" stroke="#B91C1C" strokeWidth="1.4" />
        <line x1={toX(3.44)} y1={toY(3.2)} x2={toX(3.44)} y2={toY(2.68)} stroke="#B91C1C" strokeWidth="0.9" strokeDasharray="2 2" />
        <rect x={toX(2.86)} y={toY(2.68)} width={94} height={19} rx="2" fill={highlightId === 'E-03' ? '#101722' : '#FFFFFF'} stroke="#B91C1C" strokeWidth="1.2" />
        <text x={toX(2.86) + 7} y={toY(2.68) + 12.5} fontFamily="IBM Plex Mono, monospace" fontSize="8.5" fontWeight="600" fill={highlightId === 'E-03' ? '#FFFFFF' : '#141923'}>
          E-03 · +180mm
        </text>
      </g>

      {/* P-02 planned + observed */}
      <g opacity={!highlightId || highlightId === 'P-02' ? 1 : 0.38}>
        <circle cx={toX(1.2)} cy={toY(3.6) + 7} r="6.5" fill="#ECFEFF" stroke="#0E7490" strokeWidth="1.4" />
        <circle cx={toX(1.22)} cy={toY(3.6) + 7} r="3.8" fill="#D97706" stroke="#15803D" strokeWidth="1.2" />
        <line x1={toX(1.2)} y1={toY(2.58)} x2={toX(1.2)} y2={toY(3.44)} stroke="#15803D" strokeWidth="0.9" strokeDasharray="2 2" />
        <rect x={toX(0.6)} y={toY(2.58)} width={90} height={19} rx="2" fill={highlightId === 'P-02' ? '#101722' : '#FFFFFF'} stroke="#15803D" strokeWidth="1.2" />
        <text x={toX(0.6) + 7} y={toY(2.58) + 12.5} fontFamily="IBM Plex Mono, monospace" fontSize="8.5" fontWeight="600" fill={highlightId === 'P-02' ? '#FFFFFF' : '#141923'}>
          P-02 · ≈22mm
        </text>
      </g>

      {/* H-01 planned only — NO false observed marker */}
      <g opacity={!highlightId || highlightId === 'H-01' ? 1 : 0.38}>
        <rect x={toX(4.2) - 11} y={toY(2.15) - 11} width={11} height={22} fill="#ECFEFF" stroke="#0E7490" strokeWidth="1.4" />
        <line x1={toX(2.65) + 96} y1={toY(2.15)} x2={toX(4.2) - 11} y2={toY(2.15)} stroke="#B45309" strokeWidth="0.9" strokeDasharray="2 2" />
        <rect x={toX(2.65)} y={toY(2.27)} width={96} height={19} rx="2" fill={highlightId === 'H-01' ? '#101722' : '#FFFFFF'} stroke="#B45309" strokeWidth="1.2" />
        <text x={toX(2.65) + 7} y={toY(2.27) + 12.5} fontFamily="IBM Plex Mono, monospace" fontSize="8.5" fontWeight="600" fill={highlightId === 'H-01' ? '#FFFFFF' : '#141923'}>
          H-01 · INSPECT
        </text>
      </g>

      {/* North arrow + sheet ref */}
      <g transform="translate(432,42)" fontFamily="IBM Plex Mono, monospace">
        <circle cx="0" cy="0" r="14" fill="#FFFFFF" stroke="#475569" strokeWidth="0.9" />
        <path d="M0 -9 L4 5 L0 2 L-4 5 Z" fill="#141923" />
        <text x="0" y="24" textAnchor="middle" fontSize="8" fontWeight="600" fill="#141923">N</text>
      </g>
      <text x="456" y="358" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="8" fill="#64748B">
        MEP-K204 · REV B · EXTRACT
      </text>
    </svg>
  );
}
