import { useState } from 'react';
import { ArrowRight, Box, ClipboardCheck, FileText, ScanLine, X } from 'lucide-react';
import {
  DEMO_PROJECT,
  INACTIVE_SAMPLE_PROJECTS,
  type InactiveSampleProject,
  type RouteId,
} from '../data/demoProject';
import type { SummaryCounts } from '../utils/siteLogic';
import type { WorkspaceViewMode } from '../data/spatialModel';
import { CapturePosterCard } from './CapturePosterCard';

interface ProjectsViewProps {
  counts: SummaryCounts;
  onNavigate: (
    route: RouteId,
    focusComponentId?: undefined,
    viewMode?: WorkspaceViewMode,
  ) => void;
}

const SAMPLE_PREVIEW_IMAGES = ['/images/rooms/living.webp', '/images/rooms/master.webp'];

export function ProjectsView({ counts, onNavigate }: ProjectsViewProps) {
  const [previewProject, setPreviewProject] = useState<InactiveSampleProject | null>(null);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#6B8FFF]">
          Spatial Portfolio
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-[-0.03em] text-white">Projects</h1>
        <p className="mt-1.5 text-sm text-[#8E98AB]">
          One primary demonstration environment is loaded with complete local data across every workflow.
        </p>
      </div>

      {/* Primary project showcase card */}
      <article className="wl-card overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 relative min-h-[270px] bg-[#090B11] border-b lg:border-b-0 lg:border-r border-white/[0.08]">
            <CapturePosterCard
              compact
              imageSrc="/images/rooms/kitchen.webp"
              onOpenReality={() => onNavigate('model3d', undefined, 'reality')}
            />
          </div>

          <div className="lg:col-span-7 p-7 flex flex-col justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#8E98AB]">
                <span className="px-2.5 py-0.5 rounded-full bg-[#22D3EE]/12 border border-[#22D3EE]/30 text-[#22D3EE] font-mono text-[10px] uppercase tracking-[0.06em]">
                  {DEMO_PROJECT.statusLabel}
                </span>
                <span className="font-mono tabular-nums">4.20 m × 3.60 m × 2.80 m</span>
              </div>

              <h2 className="mt-3 text-2xl font-semibold tracking-[-0.02em] text-white">
                {DEMO_PROJECT.name}
              </h2>
              <p className="mt-1 text-sm text-[#A1AAB8]">
                {DEMO_PROJECT.block} · {DEMO_PROJECT.unit} · {DEMO_PROJECT.space} ·{' '}
                {DEMO_PROJECT.location}
              </p>

              <div className="mt-5 flex flex-wrap gap-3 text-xs font-mono tabular-nums">
                <span className="px-2.5 py-1 rounded-full bg-white/[0.05] text-[#F5F7FA]">
                  {counts.totalComponents} components
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#F87171]/12 text-[#F87171]">
                  {counts.deviations} deviation
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#4ADE80]/12 text-[#4ADE80]">
                  {counts.withinDemoTolerance} within tolerance
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#FBBF24]/12 text-[#FBBF24]">
                  {counts.requiresInspection} inspection
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => onNavigate('overview')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#06070B] bg-white rounded-full hover:bg-[#2E5CFF] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Open project
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              {[
                { id: 'drawing' as RouteId, label: 'Drawing', icon: FileText },
                { id: 'model3d' as RouteId, label: '3D Model', icon: Box },
                { id: 'verification' as RouteId, label: 'Verification', icon: ClipboardCheck },
                { id: 'ar' as RouteId, label: 'Field AR', icon: ScanLine },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigate(id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#A1AAB8] border border-white/[0.1] rounded-full hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </article>

      {/* Inactive sample previews */}
      <section className="space-y-4">
        <h2 className="text-xs font-mono uppercase tracking-[0.08em] text-[#6B7587]">
          Sample Previews (Inactive — No Data Loaded)
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {INACTIVE_SAMPLE_PROJECTS.map((sample, idx) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => setPreviewProject(sample)}
              className="group text-left wl-card overflow-hidden hover:border-[#2E5CFF]/50 transition-all cursor-pointer"
            >
              <div className="relative h-44 overflow-hidden bg-[#090B11]">
                <img
                  src={SAMPLE_PREVIEW_IMAGES[idx % SAMPLE_PREVIEW_IMAGES.length]}
                  alt={sample.name}
                  className="w-full h-full object-cover opacity-70 group-hover:opacity-90 group-hover:scale-[1.03] transition-all duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0D1018] via-transparent to-transparent" />
                <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-black/70 border border-white/[0.12] text-[10px] font-mono uppercase text-[#A1AAB8]">
                  Inactive Preview
                </span>
              </div>
              <div className="p-5">
                <h3 className="text-base font-semibold text-white">{sample.name}</h3>
                <p className="mt-1 text-sm text-[#A1AAB8]">
                  {sample.subtitle} · {sample.location}
                </p>
                <p className="mt-1.5 text-xs text-[#6B7587]">{sample.discipline}</p>
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#6B8FFF]">
                  View preview note
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {previewProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sample-preview-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setPreviewProject(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#0D1018] border border-white/[0.12] p-6 shadow-2xl text-[#F5F7FA]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#8E98AB]">
                  Sample preview · Inactive
                </p>
                <h3 id="sample-preview-title" className="mt-1 text-lg font-semibold text-white">
                  {previewProject.name}
                </h3>
                <p className="text-sm text-[#A1AAB8] mt-0.5">
                  {previewProject.subtitle} · {previewProject.location}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close sample preview dialog"
                onClick={() => setPreviewProject(null)}
                className="p-1.5 text-[#8E98AB] hover:text-white rounded-full hover:bg-white/[0.08] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-4 text-sm text-[#A1AAB8] leading-relaxed">{previewProject.previewNote}</p>
            <ul className="mt-4 space-y-2 border-t border-white/[0.08] pt-4 text-xs text-[#8E98AB]">
              {previewProject.includedScope.map((line) => (
                <li key={line}>• {line}</li>
              ))}
            </ul>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPreviewProject(null)}
                className="px-4 py-2 text-xs font-medium text-[#A1AAB8] border border-white/[0.12] rounded-full hover:bg-white/[0.06] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewProject(null);
                  onNavigate('overview');
                }}
                className="px-4 py-2 text-xs font-medium text-white bg-[#2E5CFF] rounded-full hover:bg-[#1E47E6] cursor-pointer"
              >
                Open Cedar Heights
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
