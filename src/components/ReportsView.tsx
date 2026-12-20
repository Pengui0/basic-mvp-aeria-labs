import { useState } from 'react';
import { AlertCircle, Check, Copy, Download, Printer } from 'lucide-react';
import {
  DEMO_PROJECT,
  DEMO_REPORT_DATE_LABEL,
  DEMO_REPORT_DISCLAIMER,
  DEMO_REPORT_ID,
  ISSUE_STATUS_META,
  STATUS_META,
  type CoordinationIssue,
  type ProjectComponent,
  type UserRole,
} from '../data/demoProject';
import {
  buildCompactIssueSummary,
  formatCoordTuple,
  type SummaryCounts,
} from '../utils/siteLogic';
import { KitchenPlanExtract } from './KitchenPlanExtract';
import { AeriaLogo } from './AeriaLogo';

interface ReportsViewProps {
  components: ProjectComponent[];
  issues: CoordinationIssue[];
  counts: SummaryCounts;
  role: UserRole;
}

function ReportLogoMark() {
  return (
    <>
      <AeriaLogo className="w-6 h-6 print:hidden" variant="dark" />
      <AeriaLogo className="w-6 h-6 hidden print:block" variant="light" />
    </>
  );
}

export function ReportsView({ components, issues, counts, role }: ReportsViewProps) {
  const [copied, setCopied] = useState(false);

  const summaryText = buildCompactIssueSummary(DEMO_PROJECT.name, components, issues);

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = summaryText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
    }
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadJson = () => {
    const payload = {
      reportId: DEMO_REPORT_ID,
      dateLabel: DEMO_REPORT_DATE_LABEL,
      disclaimer: DEMO_REPORT_DISCLAIMER,
      perspective: role,
      project: DEMO_PROJECT,
      components,
      issues,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${DEMO_REPORT_ID.toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const issuesForComponent = (compId: string) =>
    issues.filter((i) => i.componentId === compId);

  return (
    <div className="space-y-5">
      {/* Action toolbar (hidden when printing) */}
      <div className="flex flex-wrap items-end justify-between gap-4 no-print">
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#F5F7FA]">Reports</h1>
          <p className="mt-1 text-sm text-[#A1AAB8]">
            Live verification report preview synced with current issue statuses and engineer responses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#F5F7FA] bg-[#0D1018] border border-white/[0.14] rounded-md hover:bg-white/[0.06] cursor-pointer whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#4ADE80]" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Summary copied' : 'Copy summary'}
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#A1AAB8] bg-[#0D1018]/90 border border-white/[0.09] rounded-md hover:bg-white/[0.06] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#101722] rounded-md hover:bg-[#1E47E6] cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save as PDF
          </button>
        </div>
      </div>

      {/* Printable Report Sheet */}
      <article className="report-sheet bg-[#0D1018]/90 border border-white/[0.09] rounded-lg p-6 lg:p-8 space-y-6 shadow-[0_16px_40px_rgba(0,0,0,0.32)]">
        {/* Branded report header */}
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#2E5CFF] pb-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-sm font-semibold tracking-[0.06em] text-white">
              <ReportLogoMark />
              <span>AERIA LABS</span>
              <span className="text-[#CBD5E1] font-normal">|</span>
              <span className="font-mono text-xs font-medium tracking-normal text-[#6B8FFF]">
                SITE VERIFICATION REPORT
              </span>
            </div>
            <h2 className="text-xl font-semibold text-[#F5F7FA]">
              {DEMO_PROJECT.name} — {DEMO_PROJECT.block} · {DEMO_PROJECT.unit} · {DEMO_PROJECT.space}
            </h2>
            <p className="text-xs text-[#6B7587]">
              {DEMO_PROJECT.location} · {DEMO_PROJECT.room.widthM.toFixed(2)} m × {DEMO_PROJECT.room.depthM.toFixed(2)} m × {DEMO_PROJECT.room.heightM.toFixed(2)} m · Origin: {DEMO_PROJECT.room.origin}
            </p>
          </div>

          <div className="text-left sm:text-right text-xs font-mono space-y-1 tabular-nums">
            <div className="font-semibold text-[#F5F7FA]">{DEMO_REPORT_ID}</div>
            <div className="text-[#6B8FFF] font-medium">{DEMO_REPORT_DATE_LABEL}</div>
            <div className="text-[#6B7587]">{DEMO_PROJECT.sheetPackage}</div>
            <div className="text-[#6B7587] font-sans">View: {role}</div>
          </div>
        </header>

        {/* Prominent disclaimer banner */}
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-md bg-[#FBBF24]/10 border border-[#FBBF24]/30 text-xs text-[#FDE68A]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FBBF24]" />
          <p className="font-medium leading-relaxed">{DEMO_REPORT_DISCLAIMER}</p>
        </div>

        {/* Summary counts */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 border-b border-white/[0.08] pb-5">
          <div className="p-3 rounded bg-white/[0.03] border border-white/[0.08]">
            <div className="text-[11px] text-[#6B7587]">Tracked</div>
            <div className="mt-0.5 text-lg font-mono font-semibold text-[#F5F7FA]">
              {counts.totalComponents}
            </div>
          </div>
          <div className="p-3 rounded bg-white/[0.03] border border-white/[0.08]">
            <div className="text-[11px] text-[#6B7587]">Deviation</div>
            <div className="mt-0.5 text-lg font-mono font-semibold text-[#F87171]">
              {counts.deviations}
            </div>
          </div>
          <div className="p-3 rounded bg-white/[0.03] border border-white/[0.08]">
            <div className="text-[11px] text-[#6B7587]">Within tol.</div>
            <div className="mt-0.5 text-lg font-mono font-semibold text-[#4ADE80]">
              {counts.withinDemoTolerance}
            </div>
          </div>
          <div className="p-3 rounded bg-white/[0.03] border border-white/[0.08]">
            <div className="text-[11px] text-[#6B7587]">Inspection</div>
            <div className="mt-0.5 text-lg font-mono font-semibold text-[#FBBF24]">
              {counts.requiresInspection}
            </div>
          </div>
          <div className="p-3 rounded bg-white/[0.03] border border-white/[0.08]">
            <div className="text-[11px] text-[#6B7587]">Open / Review</div>
            <div className="mt-0.5 text-lg font-mono font-semibold text-[#FBBF24]">
              {counts.openIssues} / {counts.inReviewIssues}
            </div>
          </div>
          <div className="p-3 rounded bg-white/[0.03] border border-white/[0.08]">
            <div className="text-[11px] text-[#6B7587]">Resolved</div>
            <div className="mt-0.5 text-lg font-mono font-semibold text-[#4ADE80]">
              {counts.resolvedIssues}
            </div>
          </div>
        </section>

        {/* Component findings table + Status Legend */}
        <section className="space-y-3 report-avoid-break">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#F5F7FA]">Component findings (E-03, P-02, H-01)</h3>
            <span className="text-[11px] text-[#6B7587]">Coordinates from SW floor corner (m)</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] bg-white/[0.03] text-[#6B7587]">
                  <th className="py-2.5 pl-3 pr-2">ID</th>
                  <th className="py-2.5 px-2">Component</th>
                  <th className="py-2.5 px-2">Planned (m)</th>
                  <th className="py-2.5 px-2">Observed (m)</th>
                  <th className="py-2.5 px-2">Difference</th>
                  <th className="py-2.5 px-2">Status</th>
                  <th className="py-2.5 pl-2 pr-3">Issue / Engineer response</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {components.map((c) => {
                  const linked = issuesForComponent(c.id);
                  const latestWithResp = linked.find((i) => i.engineerDisposition) ?? linked[0];
                  return (
                    <tr key={c.id} className="align-top">
                      <td className="py-3 pl-3 pr-2 font-mono font-semibold text-[#F5F7FA] whitespace-nowrap">
                        {c.id}
                      </td>
                      <td className="py-3 px-2">
                        <div className="font-medium text-[#F5F7FA]">{c.name}</div>
                        <div className="text-[11px] text-[#6B7587]">{c.discipline} · {c.sheetRef}</div>
                      </td>
                      <td className="py-3 px-2 font-mono tabular-nums text-[#6B8FFF] whitespace-nowrap">
                        {formatCoordTuple(c.plannedPosition)}
                      </td>
                      <td className="py-3 px-2 font-mono tabular-nums text-[#F5F7FA] whitespace-nowrap">
                        {formatCoordTuple(c.observedPosition)}
                      </td>
                      <td className="py-3 px-2 font-mono tabular-nums whitespace-nowrap text-[#F5F7FA]">
                        {c.deviationLabel}
                        {c.demoToleranceMm !== null && (
                          <div className="text-[10px] text-[#6B7587]">
                            Tol. {c.demoToleranceMm} mm (demo)
                          </div>
                        )}
                      </td>
                      <td className={`py-3 px-2 font-medium whitespace-nowrap ${STATUS_META[c.status].textClass}`}>
                        {STATUS_META[c.status].label}
                      </td>
                      <td className="py-3 pl-2 pr-3 text-[#A1AAB8] leading-snug max-w-[240px]">
                        {latestWithResp ? (
                          <div className="space-y-0.5">
                            <div className="font-mono text-[10px] text-[#6B7587]">
                              {latestWithResp.id} ·{' '}
                              <span className={ISSUE_STATUS_META[latestWithResp.status].textClass}>
                                {latestWithResp.status}
                              </span>
                            </div>
                            {latestWithResp.engineerDisposition ? (
                              <>
                                <div className="font-medium text-[#BAE6FD]">
                                  {latestWithResp.engineerDisposition}
                                </div>
                                <div className="text-[11px] text-[#A1AAB8]">
                                  {latestWithResp.engineerResponse}
                                </div>
                              </>
                            ) : (
                              <div className="text-[11px] text-[#6B7587]">
                                Awaiting Design Engineer response
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-[#6B7587]">No open issue</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Status Legend */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-[11px] text-[#A1AAB8]">
            <span className="font-semibold text-[#F5F7FA]">Status legend:</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#ECFEFF] border border-[#2E5CFF] inline-block" />
              Design intent
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#D97706] inline-block" />
              Observed / requires inspection
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#B91C1C] inline-block" />
              Deviation
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#15803D] inline-block" />
              Within demo tolerance
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#64748B] inline-block" />
              Architecture
            </span>
          </div>
        </section>

        {/* Evidence / Sample drawing extract + Live Issue Register */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 border-t border-white/[0.08] pt-5 report-avoid-break">
          <div className="lg:col-span-5 space-y-2">
            <h3 className="text-sm font-semibold text-[#F5F7FA]">Drawing context extract</h3>
            <KitchenPlanExtract />
            <p className="text-[11px] text-[#6B7587] leading-relaxed">
              Vector extract of embedded sheet <span className="font-mono">MEP-K204 · Rev B</span>. H-01 exhaust sleeve shows planned position only (observed unknown).
            </p>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <h3 className="text-sm font-semibold text-[#F5F7FA]">
              Issues & engineer responses ({issues.length})
            </h3>
            <ul className="divide-y divide-white/[0.06] border border-white/[0.08] rounded-md text-xs">
              {issues.map((i) => {
                const iMeta = ISSUE_STATUS_META[i.status];
                return (
                  <li key={i.id} className="p-3.5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 font-mono">
                        <span className="font-semibold text-[#F5F7FA]">{i.id}</span>
                        <span className="text-[#94A3B8]">·</span>
                        <span className="font-semibold text-[#6B8FFF]">{i.componentId}</span>
                        <span className="text-[#94A3B8]">·</span>
                        <span className="text-[#A1AAB8]">{i.severity}</span>
                        {i.reason && (
                          <span className="font-sans text-[11px] text-[#6B7587]">({i.reason})</span>
                        )}
                      </div>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-medium rounded border whitespace-nowrap ${iMeta.textClass} ${iMeta.bgClass} ${iMeta.borderClass}`}
                      >
                        {i.status}
                      </span>
                    </div>
                    <div className="font-medium text-[#F5F7FA]">{i.title}</div>
                    <div className="text-[11px] text-[#A1AAB8]">{i.summary}</div>
                    <div className="text-[11px] text-[#6B7587]">Action: {i.nextAction}</div>
                    {i.engineerDisposition && (
                      <div className="mt-1.5 rounded bg-[#22D3EE]/10 border border-[#22D3EE]/30 px-2.5 py-1.5 text-[11px] text-[#BAE6FD]">
                        <span className="font-semibold">{i.engineerDisposition}: </span>
                        {i.engineerResponse}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* Footer disclaimer */}
        <footer className="border-t border-white/[0.08] pt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B7587]">
          <span>{DEMO_REPORT_DISCLAIMER}</span>
          <span className="font-mono">
            {DEMO_REPORT_ID} · {DEMO_REPORT_DATE_LABEL} · Browser print output
          </span>
        </footer>
      </article>
    </div>
  );
}
