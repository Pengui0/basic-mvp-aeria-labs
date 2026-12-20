import { useState } from 'react';
import { ArrowRight, Check, Copy, Play, RotateCcw, ShieldAlert } from 'lucide-react';
import { DEMO_PROJECT, DEMO_REPORT_ID } from '../data/demoProject';
import {
  PITCH_90_SEC,
  PRESENTER_DISCLOSURES,
  PRESENTER_STEPS,
  SCRIPT_3_MIN,
} from '../data/demoScripts';

interface DemoNotesViewProps {
  onStartPresenter: (stepIndex?: number) => void;
  onResetDemo: () => void;
}

function copyTextFallback(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    });
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
  return Promise.resolve();
}

export function DemoNotesView({ onStartPresenter, onResetDemo }: DemoNotesViewProps) {
  const [copiedId, setCopiedId] = useState<'pitch' | 'script' | null>(null);

  const handleCopy = async (id: 'pitch' | 'script') => {
    const text =
      id === 'pitch'
        ? [
            `AERIA Site Intelligence — ${PITCH_90_SEC.title}`,
            '',
            ...PITCH_90_SEC.sections.map((s) => `[${s.time}] ${s.heading}\n${s.text}`),
          ].join('\n\n')
        : [
            `AERIA Site Intelligence — ${SCRIPT_3_MIN.title}`,
            '',
            ...SCRIPT_3_MIN.sections.map((s) => `[${s.time}] ${s.step}\n${s.text}`),
          ].join('\n\n');

    await copyTextFallback(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono font-medium text-[#6B8FFF]">
            DEMO_NOTES.md · LIVE PRESENTATION GUIDE
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.03em] text-[#F5F7FA]">
            Demo Notes
          </h1>
          <p className="mt-1 text-sm text-[#A1AAB8]">
            Honest presenter scripts for the hardcoded interactive prototype — no external APIs, scans, or live AR claims.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#A1AAB8] bg-[#0D1018]/90 border border-white/[0.09] rounded-md hover:bg-white/[0.06] cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset demo
          </button>
          <button
            type="button"
            onClick={() => onStartPresenter(0)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#101722] rounded-md hover:bg-[#1E47E6] cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            Launch Presenter Mode
          </button>
        </div>
      </div>

      {/* Honesty / reliability banner */}
      <section className="bg-[#FBBF24]/10 border border-[#FBBF24]/30 rounded-lg p-5 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#FDE68A]">
          <ShieldAlert className="w-4 h-4 text-[#FBBF24] shrink-0" />
          Honesty disclosures & demo reliability guarantees
        </div>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-[#FDE68A] leading-relaxed list-disc pl-4">
          {PRESENTER_DISCLOSURES.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      {/* Canonical numbers quick reference */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#0D1018]/90 border border-white/[0.09] rounded-lg p-4">
          <div className="text-[11px] text-[#6B7587]">Room & origin</div>
          <div className="mt-1 font-mono text-xs font-semibold text-[#F5F7FA]">
            4.20 × 3.60 × 2.80 m
          </div>
          <div className="mt-0.5 text-[11px] text-[#6B7587]">SW corner (0,0,0) · X east</div>
        </div>
        <div className="bg-[#0D1018]/90 border border-white/[0.09] rounded-lg p-4">
          <div className="text-[11px] text-[#6B7587]">E-03 socket</div>
          <div className="mt-1 font-mono text-xs font-semibold text-[#F87171]">180 mm east</div>
          <div className="mt-0.5 text-[11px] text-[#6B7587]">50 mm demo tolerance</div>
        </div>
        <div className="bg-[#0D1018]/90 border border-white/[0.09] rounded-lg p-4">
          <div className="text-[11px] text-[#6B7587]">P-02 water inlet</div>
          <div className="mt-1 font-mono text-xs font-semibold text-[#4ADE80]">≈ 22 mm offset</div>
          <div className="mt-0.5 text-[11px] text-[#6B7587]">Within demo tolerance</div>
        </div>
        <div className="bg-[#0D1018]/90 border border-white/[0.09] rounded-lg p-4">
          <div className="text-[11px] text-[#6B7587]">H-01 & report</div>
          <div className="mt-1 font-mono text-xs font-semibold text-[#FBBF24]">Unknown (inspect)</div>
          <div className="mt-0.5 font-mono text-[11px] text-[#6B7587]">{DEMO_REPORT_ID}</div>
        </div>
      </section>

      {/* Two script cards side by side on wide screens */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* 90-second pitch script */}
        <section className="xl:col-span-5 bg-[#0D1018]/90 border border-white/[0.09] rounded-lg overflow-hidden shadow-[0_16px_40px_rgba(0,0,0,0.32)]">
          <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#F5F7FA]">{PITCH_90_SEC.title}</h2>
              <p className="text-xs text-[#6B7587] font-mono mt-0.5">
                Target pacing: {PITCH_90_SEC.duration} · {DEMO_PROJECT.name}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('pitch')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[#A1AAB8] border border-white/[0.08] rounded hover:bg-white/[0.06] cursor-pointer whitespace-nowrap"
            >
              {copiedId === 'pitch' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy script
                </>
              )}
            </button>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {PITCH_90_SEC.sections.map((section) => (
              <div key={section.time} className="p-5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-[#F5F7FA]">{section.heading}</h3>
                  <span className="font-mono text-[11px] text-[#6B8FFF] tabular-nums">
                    {section.time}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#A1AAB8]">{section.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 3-minute click-through script */}
        <section className="xl:col-span-7 bg-[#0D1018]/90 border border-white/[0.09] rounded-lg overflow-hidden shadow-[0_16px_40px_rgba(0,0,0,0.32)]">
          <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#F5F7FA]">{SCRIPT_3_MIN.title}</h2>
              <p className="text-xs text-[#6B7587] font-mono mt-0.5">
                Target pacing: {SCRIPT_3_MIN.duration} · Click any step to jump straight in
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('script')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[#A1AAB8] border border-white/[0.08] rounded hover:bg-white/[0.06] cursor-pointer whitespace-nowrap"
            >
              {copiedId === 'script' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy script
                </>
              )}
            </button>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {SCRIPT_3_MIN.sections.map((section, idx) => {
              const presenterStepIndex = idx === 0 ? 0 : idx - 1;
              const targetStep = PRESENTER_STEPS[presenterStepIndex];
              return (
                <div key={section.time} className="p-5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-[#6B8FFF] tabular-nums">
                        {section.time}
                      </span>
                      <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                      <h3 className="text-xs font-semibold text-[#F5F7FA]">{section.step}</h3>
                    </div>
                    {idx > 0 && targetStep && (
                      <button
                        type="button"
                        onClick={() => onStartPresenter(presenterStepIndex)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B8FFF] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Open step
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <p className="text-xs leading-relaxed text-[#A1AAB8]">{section.text}</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Note about repo markdown copy */}
      <p className="text-[11px] text-[#6B7587]">
        These exact scripts are also saved in the repository root as{' '}
        <span className="font-mono text-[#F5F7FA]">DEMO_NOTES.md</span> for offline printing or sharing with teammates.
      </p>
    </div>
  );
}
