import { BookOpen, ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { PresenterStep } from '../data/demoScripts';

interface PresenterBarProps {
  steps: PresenterStep[];
  activeIndex: number;
  onSelectStep: (index: number) => void;
  onBack: () => void;
  onNext: () => void;
  onOpenNotes: () => void;
  onExit: () => void;
}

export function PresenterBar({
  steps,
  activeIndex,
  onSelectStep,
  onBack,
  onNext,
  onOpenNotes,
  onExit,
}: PresenterBarProps) {
  const step = steps[activeIndex] ?? steps[0];
  const isFirst = activeIndex <= 0;
  const isLast = activeIndex >= steps.length - 1;

  return (
    <div
      role="region"
      aria-label="Guided presenter sequence"
      className="no-print sticky top-14 z-30 bg-[#0D111C]/95 backdrop-blur-md border-b border-[#2E5CFF]/30 px-4 lg:px-6 py-2.5 text-[#F5F7FA]"
    >
      <div className="max-w-[1440px] mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-2.5">
        <div className="flex items-start md:items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2 py-0.5 rounded-full bg-[#2E5CFF]/20 border border-[#2E5CFF]/40 font-mono text-[10px] font-semibold text-[#93B4FF] tabular-nums">
              {step.number} / {steps.length}
            </span>
            <span className="text-xs font-semibold text-white whitespace-nowrap">
              {step.title}
            </span>
          </div>
          <span aria-hidden="true" className="hidden md:inline text-white/20">
            —
          </span>
          <p className="text-xs text-[#A1AAB8] leading-snug">{step.cue}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="tablist"
            aria-label="Presenter steps"
            className="hidden sm:flex items-center gap-1 mr-1"
          >
            {steps.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={idx === activeIndex}
                aria-label={`Step ${s.number}: ${s.title}`}
                title={`${s.number}. ${s.title}`}
                onClick={() => onSelectStep(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === activeIndex
                    ? 'w-5 bg-[#2E5CFF]'
                    : idx < activeIndex
                      ? 'w-2 bg-[#2E5CFF]/45 hover:bg-[#2E5CFF]/70'
                      : 'w-2 bg-white/15 hover:bg-white/30'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={onBack}
            disabled={isFirst}
            className="inline-flex items-center gap-1 px-3 py-1 text-[11px] font-medium rounded-full border border-white/[0.14] bg-white/[0.04] text-[#F5F7FA] hover:bg-white/[0.1] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Back
          </button>

          <button
            type="button"
            onClick={isLast ? onExit : onNext}
            className="inline-flex items-center gap-1 px-3.5 py-1 text-[11px] font-medium rounded-full bg-[#2E5CFF] text-white hover:bg-[#1E47E6] cursor-pointer whitespace-nowrap"
          >
            {isLast ? 'Finish' : 'Next'}
            {!isLast && <ChevronRight className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={onOpenNotes}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-full text-[#8E98AB] hover:text-white hover:bg-white/[0.06] cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Notes
          </button>

          <button
            type="button"
            onClick={onExit}
            aria-label="Exit presenter mode"
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-full text-[#8E98AB] hover:text-white hover:bg-white/[0.06] cursor-pointer whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            Exit
          </button>
        </div>
      </div>
    </div>
  );
}
