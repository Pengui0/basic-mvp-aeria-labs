import { useState } from 'react';
import { Box, Maximize2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import {
  DEMO_PROJECT,
  STATUS_META,
  type ComponentId,
  type Discipline,
  type ProjectComponent,
  type RouteId,
  type UserRole,
} from '../data/demoProject';
import {
  formatCoordTuple,
  getRoleNextAction,
  type DisciplineFilters,
} from '../utils/siteLogic';

interface DrawingViewProps {
  components: ProjectComponent[];
  selectedId: ComponentId;
  disciplines: DisciplineFilters;
  role: UserRole;
  onToggleDiscipline: (d: Discipline) => void;
  onSelectComponent: (id: ComponentId) => void;
  onNavigate: (route: RouteId, focusComponentId?: ComponentId) => void;
}

const SCALE = 120; // px per meter
const ORIGIN_X = 118; // SW corner X in SVG viewBox
const ORIGIN_Y = 498; // SW corner Y in SVG viewBox (Z=0 south edge)
const W_PX = DEMO_PROJECT.room.widthM * SCALE; // 504
const D_PX = DEMO_PROJECT.room.depthM * SCALE; // 432

export function DrawingView({
  components,
  selectedId,
  disciplines,
  role,
  onToggleDiscipline,
  onSelectComponent,
  onNavigate,
}: DrawingViewProps) {
  const [zoom, setZoom] = useState(1);
  const [showArchitectural, setShowArchitectural] = useState(true);
  const [showPlanned, setShowPlanned] = useState(true);
  const [showObserved, setShowObserved] = useState(true);

  const selected = components.find((c) => c.id === selectedId) ?? components[0];

  // Canonical SW-origin coordinates -> vector SVG coordinates (X east = right, Z north = up)
  const toX = (rx: number) => ORIGIN_X + rx * SCALE;
  const toY = (rz: number) => ORIGIN_Y - rz * SCALE;

  const handleReset = () => {
    setZoom(1);
    setShowArchitectural(true);
    setShowPlanned(true);
    setShowObserved(true);
  };

  return (
    <div className="space-y-3.5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono text-[#6B8FFF] font-medium">
            Sample drawing · Embedded demo asset
          </div>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.03em] text-[#F5F7FA]">
            Drawing Viewer
          </h1>
          <p className="mt-1 text-sm text-[#A1AAB8]">
            Vector plan <span className="font-mono">AERIA_Embedded_Demo_Drawing.svg</span> synchronized with the 3D Site Model coordinate frame.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('model3d', selected.id)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#101722] rounded-md hover:bg-[#1E47E6] cursor-pointer whitespace-nowrap shrink-0"
        >
          <Box className="w-3.5 h-3.5" />
          Inspect {selected.id} in 3D
        </button>
      </div>

      {/* Layer + Zoom toolbar (no upload / no file import!) */}
      <div className="bg-[#0D1018]/90 border border-white/[0.09] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#A1AAB8]">
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={showArchitectural}
              onChange={(e) => setShowArchitectural(e.target.checked)}
              className="accent-[#64748B]"
            />
            Architectural
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={disciplines.Electrical}
              onChange={() => onToggleDiscipline('Electrical')}
              className="accent-[#B91C1C]"
            />
            Electrical
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={disciplines.Plumbing}
              onChange={() => onToggleDiscipline('Plumbing')}
              className="accent-[#15803D]"
            />
            Plumbing
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={disciplines.HVAC}
              onChange={() => onToggleDiscipline('HVAC')}
              className="accent-[#B45309]"
            />
            HVAC/Ventilation
          </label>
          <span aria-hidden="true" className="hidden sm:inline text-[#E2E0D8]">|</span>
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap font-medium text-[#6B8FFF]">
            <input
              type="checkbox"
              checked={showPlanned}
              onChange={(e) => setShowPlanned(e.target.checked)}
              className="accent-[#2E5CFF]"
            />
            Planned markers
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none whitespace-nowrap font-medium text-[#FBBF24]">
            <input
              type="checkbox"
              checked={showObserved}
              onChange={(e) => setShowObserved(e.target.checked)}
              className="accent-[#B45309]"
            />
            Observed markers
          </label>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Zoom out drawing"
            onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
            className="p-1.5 text-[#A1AAB8] border border-white/[0.08] rounded hover:bg-white/[0.06] cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="w-11 text-center text-xs font-mono tabular-nums text-[#A1AAB8]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            aria-label="Zoom in drawing"
            onClick={() => setZoom((z) => Math.min(2.0, Number((z + 0.15).toFixed(2))))}
            className="p-1.5 text-[#A1AAB8] border border-white/[0.08] rounded hover:bg-white/[0.06] cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#A1AAB8] border border-white/[0.08] rounded hover:bg-white/[0.06] cursor-pointer whitespace-nowrap"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Fit
          </button>
          <button
            type="button"
            aria-label="Reset drawing view and layers"
            onClick={handleReset}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#A1AAB8] border border-white/[0.08] rounded hover:bg-white/[0.06] cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Main layout: central technical paper + right component selector/details */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-8 bg-[#0B0E17] border border-white/[0.08] rounded-lg shadow-[0_16px_40px_rgba(0,0,0,0.32)] p-4">
          <div className="overflow-auto max-h-[620px]">
            <svg
              viewBox="0 0 840 620"
              className="block mx-auto h-auto transition-[width] duration-150"
              style={{
                width: `${Math.round(zoom * 100)}%`,
                minWidth: '580px',
                maxWidth: zoom <= 1 ? '840px' : 'none',
              }}
              role="img"
              aria-label="CAD-derived plan of Cedar Heights Residences Unit 204 Kitchen"
            >
              {/* Technical sheet frame */}
              <rect x="0" y="0" width="840" height="620" fill="#FCFCFA" />
              <rect x="14" y="14" width="812" height="592" fill="none" stroke="#334155" strokeWidth="1.4" />
              <rect x="19" y="19" width="802" height="582" fill="none" stroke="#CBD5E1" strokeWidth="0.6" />

              {/* North arrow (top right inside sheet) */}
              <g transform="translate(756,64)" fontFamily="IBM Plex Mono, monospace">
                <circle cx="0" cy="0" r="21" fill="#FFFFFF" stroke="#475569" strokeWidth="1" />
                <path d="M0 -15 L6 8 L0 4 L-6 8 Z" fill="#141923" />
                <text x="0" y="34" textAnchor="middle" fontSize="10" fontWeight="600" fill="#141923">
                  N
                </text>
              </g>

              {/* Architectural Layer */}
              {showArchitectural && (
                <g data-layer="architectural">
                  {/* 0.60 m faint drafting grid */}
                  <g stroke="#E9E8E2" strokeWidth="0.8">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <line key={`gx-${i}`} x1={toX(i * 0.6)} y1={toY(3.6)} x2={toX(i * 0.6)} y2={toY(0)} />
                    ))}
                    {Array.from({ length: 7 }).map((_, i) => (
                      <line key={`gy-${i}`} x1={toX(0)} y1={toY(i * 0.6)} x2={toX(4.2)} y2={toY(i * 0.6)} />
                    ))}
                  </g>

                  {/* North-wall counter run: X [0.15..4.05], Z [2.98..3.60] */}
                  <rect
                    x={toX(0.15)}
                    y={toY(3.6)}
                    width={3.9 * SCALE}
                    height={0.62 * SCALE}
                    fill="#F2F1EC"
                    stroke="#64748B"
                    strokeWidth="1.2"
                  />

                  {/* Sink & tap centered above P-02 (X = 1.20) */}
                  <g>
                    <rect
                      x={toX(0.9)}
                      y={toY(3.49)}
                      width={0.6 * SCALE}
                      height={0.4 * SCALE}
                      rx="4"
                      fill="#FFFFFF"
                      stroke="#475569"
                      strokeWidth="1.2"
                    />
                    <rect
                      x={toX(0.96)}
                      y={toY(3.43)}
                      width={0.48 * SCALE}
                      height={0.28 * SCALE}
                      rx="2"
                      fill="none"
                      stroke="#94A3B8"
                      strokeWidth="0.9"
                    />
                    <circle cx={toX(1.2)} cy={toY(3.54)} r="4" fill="#FFFFFF" stroke="#475569" strokeWidth="1.2" />
                    <line x1={toX(1.2)} y1={toY(3.54)} x2={toX(1.2)} y2={toY(3.38)} stroke="#475569" strokeWidth="2" />
                    <rect x={toX(1.2) - 18} y={toY(2.82) - 9} width={36} height={11} fill="#FCFCFA" stroke="none" />
                    <text x={toX(1.2)} y={toY(2.82)} textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fill="#64748B">
                      SINK
                    </text>
                  </g>

                  {/* 4-burner hob centered X = 2.65 */}
                  <g>
                    <rect
                      x={toX(2.33)}
                      y={toY(3.5)}
                      width={0.64 * SCALE}
                      height={0.42 * SCALE}
                      rx="2"
                      fill="#FFFFFF"
                      stroke="#475569"
                      strokeWidth="1.2"
                    />
                    <circle cx={toX(2.49)} cy={toY(3.37)} r="9" fill="none" stroke="#475569" strokeWidth="1.1" />
                    <circle cx={toX(2.81)} cy={toY(3.37)} r="7" fill="none" stroke="#475569" strokeWidth="1.1" />
                    <circle cx={toX(2.49)} cy={toY(3.19)} r="7" fill="none" stroke="#475569" strokeWidth="1.1" />
                    <circle cx={toX(2.81)} cy={toY(3.19)} r="9" fill="none" stroke="#475569" strokeWidth="1.1" />
                    <text x={toX(2.65)} y={toY(2.82)} textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fill="#64748B">
                      HOB
                    </text>
                  </g>

                  {/* Grey Architectural Masonry Walls */}
                  <g fill="#64748B" stroke="#334155" strokeWidth="1.1">
                    {/* North wall */}
                    <rect x={ORIGIN_X - 16} y={toY(3.6) - 16} width={W_PX + 32} height={16} />
                    {/* West wall */}
                    <rect x={ORIGIN_X - 16} y={toY(3.6)} width={16} height={D_PX + 16} />
                    {/* East wall north of window (Z [1.85..3.60]) */}
                    <rect x={toX(4.2)} y={toY(3.6)} width={16} height={1.75 * SCALE} />
                    {/* East wall south of window (Z [0.00..0.55]) */}
                    <rect x={toX(4.2)} y={toY(0.55)} width={16} height={0.55 * SCALE + 16} />
                    {/* South wall west of entry (X [0.00..0.55]) */}
                    <rect x={toX(0)} y={toY(0)} width={0.55 * SCALE} height={16} />
                    {/* South wall east of entry (X [1.55..4.20]) */}
                    <rect x={toX(1.55)} y={toY(0)} width={2.65 * SCALE} height={16} />
                  </g>

                  {/* East Window opening (Z [0.55..1.85]) */}
                  <g>
                    <rect
                      x={toX(4.2) + 2}
                      y={toY(1.85)}
                      width={12}
                      height={1.3 * SCALE}
                      fill="#E0F2FE"
                      stroke="#475569"
                      strokeWidth="1"
                    />
                    <line x1={toX(4.2) + 8} y1={toY(1.85)} x2={toX(4.2) + 8} y2={toY(0.55)} stroke="#334155" strokeWidth="1.1" />
                    <text
                      x={toX(4.2) + 34}
                      y={toY(1.2)}
                      textAnchor="middle"
                      fontFamily="IBM Plex Mono, monospace"
                      fontSize="9.5"
                      fill="#475569"
                      transform={`rotate(-90 ${toX(4.2) + 34} ${toY(1.2)})`}
                    >
                      EAST WINDOW
                    </text>
                  </g>

                  {/* South Entry opening (X [0.55..1.55], 1.00 m swing door) */}
                  <g stroke="#475569" strokeWidth="1.1" fill="none">
                    <line x1={toX(0.55)} y1={toY(0)} x2={toX(0.55)} y2={toY(1.0)} strokeWidth="2.2" />
                    <path d={`M ${toX(0.55)} ${toY(1.0)} A ${SCALE} ${SCALE} 0 0 1 ${toX(1.55)} ${toY(0)}`} strokeDasharray="5 4" />
                    <text x={toX(1.05)} y={toY(0) + 32} textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fill="#475569" stroke="none">
                      ENTRY (1.00 m)
                    </text>
                  </g>

                  {/* Architectural dimension lines */}
                  <g stroke="#475569" strokeWidth="0.9" fill="#334155" fontFamily="IBM Plex Mono, monospace" fontSize="11">
                    {/* Width 4.20 m */}
                    <line x1={toX(0)} y1={toY(3.6) - 32} x2={toX(4.2)} y2={toY(3.6) - 32} />
                    <line x1={toX(0)} y1={toY(3.6) - 38} x2={toX(0)} y2={toY(3.6) - 26} />
                    <line x1={toX(4.2)} y1={toY(3.6) - 38} x2={toX(4.2)} y2={toY(3.6) - 26} />
                    <text x={toX(2.1)} y={toY(3.6) - 38} textAnchor="middle" stroke="none">
                      4.20 m (X east)
                    </text>

                    {/* Depth 3.60 m */}
                    <line x1={toX(0) - 36} y1={toY(3.6)} x2={toX(0) - 36} y2={toY(0)} />
                    <line x1={toX(0) - 42} y1={toY(3.6)} x2={toX(0) - 30} y2={toY(3.6)} />
                    <line x1={toX(0) - 42} y1={toY(0)} x2={toX(0) - 30} y2={toY(0)} />
                    <text
                      x={toX(0) - 46}
                      y={toY(1.8)}
                      textAnchor="middle"
                      stroke="none"
                      transform={`rotate(-90 ${toX(0) - 46} ${toY(1.8)})`}
                    >
                      3.60 m (Z north)
                    </text>

                    {/* Sub-dimension along X east to E-03 planned (placed at Z = 1.48 m clear of H-01 & badges) */}
                    <line x1={toX(0)} y1={toY(1.48)} x2={toX(3.35)} y2={toY(1.48)} stroke="#94A3B8" strokeDasharray="4 3" />
                    <line x1={toX(3.35)} y1={toY(1.48) + 6} x2={toX(3.35)} y2={toY(1.48) - 6} stroke="#0E7490" strokeWidth="1.1" />
                    <line x1={toX(3.35)} y1={toY(2.44)} x2={toX(3.35)} y2={toY(1.52)} stroke="#0E7490" strokeWidth="0.6" strokeDasharray="2 4" opacity="0.55" />
                    <rect x={toX(1.68) - 78} y={toY(1.48) - 15} width={156} height={13} fill="#FCFCFA" stroke="none" />
                    <text x={toX(1.68)} y={toY(1.48) - 5} textAnchor="middle" fontSize="9.5" fill="#475569" stroke="none">
                      3.35 m to E-03 planned
                    </text>
                  </g>

                  {/* Origin datum SW corner */}
                  <g fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fill="#141923">
                    <circle cx={toX(0)} cy={toY(0)} r="4.5" fill="#0E7490" />
                    <text x={toX(0) + 9} y={toY(0) - 9}>
                      (0, 0, 0) SW ORIGIN
                    </text>
                  </g>
                </g>
              )}

              {/* Electrical Layer (Reference socket + Tracked E-03) */}
              {disciplines.Electrical && (
                <g data-layer="electrical">
                  {/* Context electrical point near west side */}
                  <rect x={toX(0.45) - 7} y={toY(3.6) + 2} width={14} height={8} fill="none" stroke="#64748B" strokeWidth="1" />

                  <g className="cursor-pointer" onClick={() => onSelectComponent('E-03')}>
                    {/* Planned E-03 (cyan) */}
                    {showPlanned && (
                      <rect
                        x={toX(3.35) - 11}
                        y={toY(3.6) + 2}
                        width={22}
                        height={11}
                        fill="#ECFEFF"
                        stroke="#0E7490"
                        strokeWidth={selectedId === 'E-03' ? 2.4 : 1.6}
                      />
                    )}
                    {/* Observed E-03 (amber + red deviation flag) */}
                    {showObserved && (
                      <>
                        <rect
                          x={toX(3.53) - 11}
                          y={toY(3.6) + 2}
                          width={22}
                          height={11}
                          fill="#D97706"
                          stroke="#B91C1C"
                          strokeWidth={selectedId === 'E-03' ? 2.4 : 1.5}
                        />
                        {showPlanned && (
                          <g>
                            <line
                              x1={toX(3.35)}
                              y1={toY(3.6) + 22}
                              x2={toX(3.53)}
                              y2={toY(3.6) + 22}
                              stroke="#B91C1C"
                              strokeWidth="2"
                            />
                            <text
                              x={toX(3.44)}
                              y={toY(3.6) + 34}
                              textAnchor="middle"
                              fontFamily="IBM Plex Mono, monospace"
                              fontSize="9"
                              fontWeight="600"
                              fill="#B91C1C"
                            >
                              +180 mm
                            </text>
                          </g>
                        )}
                      </>
                    )}
                    {/* Leader line from badge to E-03 */}
                    <line
                      x1={toX(3.44)}
                      y1={toY(2.68)}
                      x2={toX(3.44)}
                      y2={toY(3.26)}
                      stroke="#B91C1C"
                      strokeWidth="1"
                      strokeDasharray="3 2"
                    />
                    {/* Clickable label badge */}
                    <rect
                      x={toX(2.94)}
                      y={toY(2.68)}
                      width={118}
                      height={25}
                      rx="3"
                      fill={selectedId === 'E-03' ? '#101722' : '#FFFFFF'}
                      stroke="#B91C1C"
                      strokeWidth={selectedId === 'E-03' ? 2.2 : 1.4}
                    />
                    <text
                      x={toX(2.94) + 11}
                      y={toY(2.68) + 16.5}
                      fontFamily="IBM Plex Mono, monospace"
                      fontSize="10.5"
                      fontWeight="600"
                      fill={selectedId === 'E-03' ? '#FFFFFF' : '#141923'}
                    >
                      E-03 · DEV
                    </text>
                  </g>
                </g>
              )}

              {/* Plumbing Layer (Tracked P-02) */}
              {disciplines.Plumbing && (
                <g data-layer="plumbing" className="cursor-pointer" onClick={() => onSelectComponent('P-02')}>
                  {showPlanned && (
                    <circle
                      cx={toX(1.2)}
                      cy={toY(3.6) + 9}
                      r="9.5"
                      fill="#ECFEFF"
                      stroke="#0E7490"
                      strokeWidth={selectedId === 'P-02' ? 2.4 : 1.6}
                    />
                  )}
                  {showObserved && (
                    <circle
                      cx={toX(1.22)}
                      cy={toY(3.6) + 9}
                      r="5.5"
                      fill="#D97706"
                      stroke="#15803D"
                      strokeWidth="1.6"
                    />
                  )}
                  <line
                    x1={toX(1.2)}
                    y1={toY(2.58)}
                    x2={toX(1.2)}
                    y2={toY(2.74)}
                    stroke="#15803D"
                    strokeWidth="1"
                    strokeDasharray="3 2"
                    opacity="0.7"
                  />
                  <line
                    x1={toX(1.2)}
                    y1={toY(2.91)}
                    x2={toX(1.2)}
                    y2={toY(3.45)}
                    stroke="#15803D"
                    strokeWidth="1"
                    strokeDasharray="3 2"
                    opacity="0.7"
                  />
                  <rect
                    x={toX(0.68)}
                    y={toY(2.58)}
                    width={126}
                    height={25}
                    rx="3"
                    fill={selectedId === 'P-02' ? '#101722' : '#FFFFFF'}
                    stroke="#15803D"
                    strokeWidth={selectedId === 'P-02' ? 2.2 : 1.4}
                  />
                  <text
                    x={toX(0.68) + 10}
                    y={toY(2.58) + 16.5}
                    fontFamily="IBM Plex Mono, monospace"
                    fontSize="10.5"
                    fontWeight="600"
                    fill={selectedId === 'P-02' ? '#FFFFFF' : '#141923'}
                  >
                    P-02 · ≈22mm
                  </text>
                </g>
              )}

              {/* HVAC / Ventilation Layer (Tracked H-01 — PLANNED ONLY, NO FALSE OBSERVED MARKER) */}
              {disciplines.HVAC && (
                <g data-layer="hvac" className="cursor-pointer" onClick={() => onSelectComponent('H-01')}>
                  {showPlanned && (
                    <>
                      <rect
                        x={toX(4.2) - 16}
                        y={toY(2.15) - 16}
                        width={16}
                        height={32}
                        fill="#ECFEFF"
                        stroke="#0E7490"
                        strokeWidth={selectedId === 'H-01' ? 2.4 : 1.6}
                      />
                      <line
                        x1={toX(4.2) - 16}
                        y1={toY(2.15) - 16}
                        x2={toX(4.2)}
                        y2={toY(2.15) + 16}
                        stroke="#0E7490"
                        strokeWidth="0.9"
                      />
                    </>
                  )}
                  <line
                    x1={toX(2.68) + 140}
                    y1={toY(2.15)}
                    x2={toX(4.2) - 16}
                    y2={toY(2.15)}
                    stroke="#B45309"
                    strokeWidth="1"
                    strokeDasharray="3 2"
                  />
                  <rect
                    x={toX(2.68)}
                    y={toY(2.26)}
                    width={140}
                    height={25}
                    rx="3"
                    fill={selectedId === 'H-01' ? '#101722' : '#FFFFFF'}
                    stroke="#B45309"
                    strokeWidth={selectedId === 'H-01' ? 2.2 : 1.4}
                  />
                  <text
                    x={toX(2.68) + 10}
                    y={toY(2.26) + 16.5}
                    fontFamily="IBM Plex Mono, monospace"
                    fontSize="10.5"
                    fontWeight="600"
                    fill={selectedId === 'H-01' ? '#FFFFFF' : '#141923'}
                  >
                    H-01 · INSPECT
                  </text>
                </g>
              )}

              {/* CAD Title Block */}
              <g transform="translate(19,544)" fontFamily="IBM Plex Mono, monospace">
                <rect x="0" y="0" width="802" height="57" fill="#F6F5F2" stroke="#334155" strokeWidth="1" />
                <line x1="510" y1="0" x2="510" y2="57" stroke="#334155" strokeWidth="0.9" />
                <line x1="650" y1="0" x2="650" y2="57" stroke="#334155" strokeWidth="0.9" />

                <text x="14" y="21" fontSize="11" fontWeight="700" fill="#141923">
                  CEDAR HEIGHTS RESIDENCES · BLOCK B · UNIT 204 · KITCHEN
                </text>
                <text x="14" y="38" fontSize="9.5" fill="#475569">
                  Sample drawing · Embedded demo asset · Not a live CAD/DWG parse
                </text>
                <text x="14" y="50" fontSize="8.5" fill="#64748B">
                  ORIGIN: SW FLOOR CORNER (0.00, 0.00, 0.00) · X EAST · Y UP · Z NORTH
                </text>

                <text x="524" y="21" fontSize="8.5" fill="#64748B">
                  DRAWING NO.
                </text>
                <text x="524" y="37" fontSize="11.5" fontWeight="700" fill="#141923">
                  MEP-K204
                </text>
                <text x="524" y="50" fontSize="8.5" fill="#475569">
                  REV B · DEMO
                </text>

                <text x="664" y="21" fontSize="8.5" fill="#64748B">
                  SCALE / UNITS
                </text>
                <text x="664" y="37" fontSize="11.5" fontWeight="700" fill="#141923">
                  1:25 @ A3
                </text>
                <text x="664" y="50" fontSize="8.5" fill="#475569">
                  Meters (mm tol.)
                </text>
              </g>
            </svg>
          </div>

          {/* Legend bar */}
          <div className="mt-3 pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-4 text-xs text-[#A1AAB8]">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 bg-[#ECFEFF] border border-[#2E5CFF] inline-block" />
                Design intent
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 bg-[#D97706] inline-block" />
                Observed demo position
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 bg-[#B91C1C] inline-block" />
                Flagged deviation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 bg-[#64748B] inline-block" />
                Architecture
              </span>
            </div>
            <span className="text-[11px] text-[#6B7587] font-mono">
              H-01 observed position unknown — no false marker shown
            </span>
          </div>
        </div>

        {/* Right column: Component selector list + Selected component detail panel */}
        <aside className="xl:col-span-4 space-y-3.5">
          <div className="bg-[#0D1018]/90 border border-white/[0.09] rounded-lg overflow-hidden shadow-[0_16px_40px_rgba(0,0,0,0.32)]">
            <div className="px-4 py-2.5 border-b border-white/[0.08] bg-white/[0.03]">
              <h2 className="text-xs font-semibold text-[#F5F7FA]">Component selector</h2>
            </div>
            <div className="divide-y divide-white/[0.06]">
              {components.map((c) => {
                const active = c.id === selected.id;
                const meta = STATUS_META[c.status];
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelectComponent(c.id)}
                    className={`w-full text-left px-4 py-2.5 transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                      active ? 'bg-[#2E5CFF]/12' : 'hover:bg-white/[0.06]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-[#F5F7FA]">{c.id}</span>
                        <span className="text-xs text-[#6B7587]">{c.discipline}</span>
                      </div>
                      <div className="text-xs text-[#A1AAB8] mt-0.5">{c.name}</div>
                    </div>
                    <span className={`text-[11px] font-medium whitespace-nowrap ${meta.textClass}`}>
                      {meta.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-[#0D1018]/90 border border-white/[0.09] rounded-lg p-4 space-y-3 shadow-[0_16px_40px_rgba(0,0,0,0.32)]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-lg font-semibold text-[#F5F7FA]">{selected.id}</span>
                <span className={`text-xs font-medium ${STATUS_META[selected.status].textClass}`}>
                  {STATUS_META[selected.status].label}
                </span>
              </div>
              <h3 className="mt-1 text-sm font-semibold text-[#F5F7FA]">{selected.name}</h3>
              <p className="text-xs text-[#6B7587] mt-0.5">{selected.wallLabel} · {selected.sheetRef}</p>
            </div>

            <div className="border-t border-white/[0.08] pt-3 space-y-1.5 text-xs font-mono tabular-nums">
              <div className="flex justify-between gap-2">
                <span className="font-sans text-[#6B7587]">Planned</span>
                <span className="text-[#6B8FFF] font-medium">{formatCoordTuple(selected.plannedPosition)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-sans text-[#6B7587]">Observed</span>
                <span className="text-[#F5F7FA]">{formatCoordTuple(selected.observedPosition)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-sans text-[#6B7587]">Difference</span>
                <span className="text-[#F5F7FA] font-medium">{selected.deviationLabel}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-sans text-[#6B7587]">Demo tolerance</span>
                <span className="text-[#A1AAB8]">
                  {selected.demoToleranceMm !== null ? `${selected.demoToleranceMm} mm` : 'N/A (pending)'}
                </span>
              </div>
            </div>

            <div className="border-t border-white/[0.08] pt-3 text-xs leading-relaxed text-[#A1AAB8] space-y-2">
              <p>{selected.explanation}</p>
              <p className="text-[#F5F7FA]">
                <span className="font-semibold">{role} action: </span>
                {getRoleNextAction(selected, role)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('verification', selected.id)}
              className="w-full py-2 text-xs font-medium text-white border border-[#2E5CFF] rounded-md hover:bg-white/[0.06] cursor-pointer"
            >
              Open in Site Verification
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
