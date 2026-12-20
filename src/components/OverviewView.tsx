import { ArrowRight, ArrowUpRight, Box, Layers } from 'lucide-react';
import {
  DEMO_PROJECT,
  STATUS_META,
  type ActivityEntry,
  type ComponentId,
  type ProjectComponent,
  type RouteId,
  type UserRole,
} from '../data/demoProject';
import { formatCoordTuple, getRoleNextAction, type SummaryCounts } from '../utils/siteLogic';
import type { WorkspaceViewMode } from '../data/spatialModel';

interface OverviewViewProps {
  components: ProjectComponent[];
  activities: ActivityEntry[];
  counts: SummaryCounts;
  role: UserRole;
  selectedId: ComponentId;
  onSelectComponent: (id: ComponentId) => void;
  onNavigate: (
    route: RouteId,
    focusComponentId?: ComponentId,
    viewMode?: WorkspaceViewMode,
  ) => void;
}

const STATUS_DOT: Record<ProjectComponent['status'], string> = {
  deviation: 'bg-[#F87171]',
  within_demo_tolerance: 'bg-[#4ADE80]',
  requires_inspection: 'bg-[#FBBF24]',
};

export function OverviewView({
  components,
  activities,
  counts,
  role,
  selectedId,
  onSelectComponent,
  onNavigate,
}: OverviewViewProps) {
  const selected = components.find((c) => c.id === selectedId) ?? components[0];
  const selMeta = STATUS_META[selected.status];

  return (
    <div className="space-y-10">
      {/* Section 1: Full-Bleed Atmospheric Spatial Stage (fits above the fold at 1280×620) */}
      <section className="space-y-0">
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#080A10] min-h-[460px] sm:h-[clamp(410px,64vh,540px)] sm:min-h-[410px]">
          {/* Full-bleed architectural room visual */}
          <img
            src="/images/rooms/kitchen.webp"
            alt="Cedar Heights Residences Unit 204 Kitchen — sample 3D environment"
            className="absolute inset-0 w-full h-full object-cover object-center lg:object-[70%_center] scale-[1.01]"
          />

          {/* Cinematic multi-stop obsidian scrim (keeps kitchen warm & sharp on the right) */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#06070B]/95 via-[#06070B]/70 to-[#06070B]/12"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#06070B]/92 via-transparent to-[#06070B]/40"
          />

          {/* Subtle architectural top datum strip */}
          <div className="relative z-10 h-full flex flex-col justify-between gap-8 p-6 sm:p-8 lg:p-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-[11px] font-mono tracking-[0.08em] uppercase text-[#CBD5E1]/90 whitespace-nowrap">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#2E5CFF]" />
                <span>{DEMO_PROJECT.sheetPackage}</span>
                <span className="text-white/25">/</span>
                <span className="tabular-nums">4.20 × 3.60 × 2.80 m</span>
                <span className="hidden sm:inline text-white/25">/</span>
                <span className="hidden sm:inline">Bengaluru</span>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('model3d', selected.id, 'reality')}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#06070B]/65 backdrop-blur-md border border-white/[0.14] text-[10px] font-mono font-medium uppercase tracking-[0.08em] text-[#E2E8F0] hover:border-white/[0.3] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Sample 3D · GLB Ready</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>

            {/* Bottom editorial lockup + floating anomaly glass chip */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-xl">
                <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#8E98AB]">
                  {role} · {DEMO_PROJECT.block} · {DEMO_PROJECT.unit} · {DEMO_PROJECT.space}
                </div>

                <h1 className="mt-2.5 text-[36px] sm:text-[46px] lg:text-[56px] font-semibold tracking-[-0.04em] text-white leading-[0.98]">
                  {DEMO_PROJECT.name}
                </h1>

                <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-[#CBD5E1]/85 max-w-md">
                  {role === 'Site Engineer'
                    ? 'Verify design-intent MEP coordinates from the south-west floor datum before closing walls or ceiling framing.'
                    : 'Compare observed site variances against approved design intent inside one unified spatial environment.'}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigate('model3d', selected.id, 'reality')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-[13px] font-medium text-[#06070B] bg-white rounded-full hover:bg-[#E2E8F0] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Box className="w-3.5 h-3.5" />
                    <span>Open 3D Interior</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('model3d', selected.id, 'engineering')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium text-white bg-white/[0.08] backdrop-blur-md border border-white/[0.18] rounded-full hover:bg-white/[0.16] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>MEP Coordination</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(role === 'Site Engineer' ? 'ar' : 'verification', selected.id)
                    }
                    className="px-3 py-2 text-[13px] font-medium text-[#CBD5E1] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {role === 'Site Engineer' ? 'Field AR →' : 'Verify Site →'}
                  </button>
                </div>
              </div>

              {/* Sculptural floating spatial focus card */}
              <button
                type="button"
                onClick={() => onNavigate('verification', selected.id)}
                className="group w-full sm:w-[320px] lg:w-[310px] text-left p-4 rounded-xl bg-[#06070B]/72 backdrop-blur-xl border border-white/[0.14] hover:border-white/[0.28] transition-all cursor-pointer shrink-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-white">
                    <span className={`w-2 h-2 rounded-full ${STATUS_DOT[selected.status]}`} />
                    <span>{selected.id}</span>
                    <span className="text-white/30">·</span>
                    <span className={selMeta.textClass}>{selected.deviationLabel}</span>
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#8E98AB] group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </div>
                <div className="mt-1.5 text-xs font-medium text-[#E2E8F0]">{selected.name}</div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#94A3B8] line-clamp-2">
                  {getRoleNextAction(selected, role)}
                </p>
              </button>
            </div>
          </div>
        </div>

        {/* Open hairline telemetry strip directly beneath hero — zero nested box chrome */}
        <div className="grid grid-cols-2 sm:grid-cols-5 border-b border-white/[0.08] py-4 sm:py-5 gap-y-4">
          {[
            {
              label: 'Tracked Points',
              value: counts.totalComponents,
              color: 'text-white',
              target: 'verification' as RouteId,
            },
            {
              label: 'Deviation',
              value: counts.deviations,
              color: 'text-[#F87171]',
              target: 'verification' as RouteId,
            },
            {
              label: 'Within Tolerance',
              value: counts.withinDemoTolerance,
              color: 'text-[#4ADE80]',
              target: 'verification' as RouteId,
            },
            {
              label: 'Needs Inspection',
              value: counts.requiresInspection,
              color: 'text-[#FBBF24]',
              target: 'verification' as RouteId,
            },
            {
              label: 'Open Issues',
              value: counts.openIssues,
              color: 'text-[#6B8FFF]',
              target: 'issues' as RouteId,
              span: true,
            },
          ].map((stat, idx) => (
            <button
              key={stat.label}
              type="button"
              onClick={() => onNavigate(stat.target)}
              className={`group text-left px-2 sm:px-5 ${idx > 0 ? 'sm:border-l sm:border-white/[0.08]' : 'sm:pl-1'} ${stat.span ? 'col-span-2 sm:col-span-1' : ''} cursor-pointer`}
            >
              <div className="text-[10px] font-mono uppercase tracking-[0.1em] text-[#6B7587] group-hover:text-[#A1AAB8] transition-colors">
                {stat.label}
              </div>
              <div className={`mt-1 text-2xl sm:text-[26px] font-semibold font-mono tabular-nums leading-none ${stat.color}`}>
                {String(stat.value).padStart(2, '0')}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Section 2: Open Editorial Spatial Index + Vertical Timeline (Zero Heavy Boxes) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left 8 cols: Full-width spacious coordinate table */}
        <div className="lg:col-span-8 min-w-0">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-white/[0.08]">
            <div>
              <h2 className="text-base font-semibold tracking-[-0.01em] text-white">
                Spatial Component Index
              </h2>
              <p className="mt-0.5 text-xs text-[#6B7587]">
                SW corner origin (0, 0, 0) · {DEMO_PROJECT.fictionalNotice}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('verification')}
              className="text-xs font-medium text-[#A1AAB8] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Compare all →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.06] text-[10px] font-mono uppercase tracking-[0.09em] text-[#6B7587]">
                  <th className="py-3 pr-3">ID</th>
                  <th className="py-3 pr-3">Component</th>
                  <th className="py-3 pr-3 hidden xl:table-cell">Planned</th>
                  <th className="py-3 pr-3">Variance</th>
                  <th className="py-3 pr-3">Status</th>
                  <th className="py-3 pr-1 text-right">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {components.map((item) => {
                  const meta = STATUS_META[item.status];
                  const active = item.id === selectedId;
                  return (
                    <tr
                      key={item.id}
                      onClick={() => onSelectComponent(item.id)}
                      className={`group cursor-pointer transition-colors ${
                        active ? 'bg-white/[0.04]' : 'hover:bg-white/[0.025]'
                      }`}
                    >
                      <td className="py-4 pr-3 font-mono text-sm font-semibold text-white whitespace-nowrap">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              active ? 'bg-[#2E5CFF]' : 'bg-white/20'
                            }`}
                          />
                          {item.id}
                        </span>
                      </td>
                      <td className="py-4 pr-3">
                        <div className="text-sm font-medium text-[#F5F7FA] whitespace-nowrap">
                          {item.name}
                        </div>
                        <div className="text-xs text-[#6B7587] whitespace-nowrap">
                          {item.discipline} · {item.wallLabel}
                        </div>
                      </td>
                      <td className="py-4 pr-3 hidden xl:table-cell font-mono text-xs tabular-nums text-[#8E98AB] whitespace-nowrap">
                        {formatCoordTuple(item.plannedPosition)}
                      </td>
                      <td className="py-4 pr-3 font-mono text-xs tabular-nums text-[#CBD5E1] whitespace-nowrap">
                        {item.deviationLabel}
                      </td>
                      <td className="py-4 pr-3 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${meta.textClass}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[item.status]}`} />
                          {meta.shortLabel}
                        </span>
                      </td>
                      <td className="py-4 pr-1 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigate('model3d', item.id, 'engineering');
                          }}
                          className="text-xs font-medium text-[#8E98AB] group-hover:text-white transition-colors cursor-pointer"
                        >
                          3D →
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right 4 cols: Architectural Vertical Field Log */}
        <div className="lg:col-span-4 min-w-0">
          <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-white/[0.08]">
            <h2 className="text-base font-semibold tracking-[-0.01em] text-white">
              Field Log
            </h2>
            <span className="text-[10px] font-mono uppercase tracking-[0.09em] text-[#6B7587]">
              Illustrative
            </span>
          </div>

          <ol className="mt-5 relative border-l border-white/[0.1] ml-1.5 space-y-5">
            {activities.slice(0, 5).map((entry, idx) => (
              <li key={entry.id} className="pl-5 relative">
                <span
                  aria-hidden="true"
                  className={`absolute -left-[4px] top-1.5 w-[7px] h-[7px] rounded-full ${
                    idx === 0 ? 'bg-[#2E5CFF]' : 'bg-[#334155]'
                  }`}
                />
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[13px] font-medium text-[#F5F7FA] leading-snug">
                    {entry.title}
                  </span>
                  <span className="text-[10px] font-mono tabular-nums text-[#6B7587] whitespace-nowrap shrink-0">
                    {entry.timestamp.replace('Illustrative · ', '')}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#8E98AB]">
                  {entry.detail}
                </p>
                {entry.relatedComponentId && (
                  <button
                    type="button"
                    onClick={() => onNavigate('verification', entry.relatedComponentId)}
                    className="mt-1.5 text-[11px] font-mono text-[#6B8FFF] hover:text-white transition-colors cursor-pointer"
                  >
                    Review {entry.relatedComponentId} →
                  </button>
                )}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Section 3: Minimal Workflow Jump Strip */}
      <section className="pt-6 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          {
            eyebrow: '01 · Portfolio',
            title: 'Projects & Spaces',
            desc: 'Cedar Heights active environment plus sample preview cards.',
            route: 'projects' as RouteId,
          },
          {
            eyebrow: '02 · Sheet MEP-K204',
            title: 'Drawing Viewer',
            desc: 'Embedded SVG plan synchronized to SW corner coordinates.',
            route: 'drawing' as RouteId,
          },
          {
            eyebrow: '03 · Simulated',
            title: 'Field AR Preview',
            desc: 'Worker-facing guidance and engineer clarification form.',
            route: 'ar' as RouteId,
          },
          {
            eyebrow: '04 · AERIA-SV-204-001',
            title: 'Verification Report',
            desc: 'Live summary with JSON export and print-ready PDF layout.',
            route: 'reports' as RouteId,
          },
        ].map((card) => (
          <button
            key={card.title}
            type="button"
            onClick={() => onNavigate(card.route)}
            className="group text-left py-2 border-b border-transparent hover:border-white/[0.2] transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.1em] text-[#6B7587]">
              <span>{card.eyebrow}</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#6B7587] group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            </div>
            <div className="mt-2 text-sm font-medium text-white group-hover:text-[#93B4FF] transition-colors">
              {card.title}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#8E98AB]">{card.desc}</p>
          </button>
        ))}
      </section>
    </div>
  );
}
