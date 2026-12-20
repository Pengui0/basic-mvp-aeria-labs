import { useEffect, useState } from 'react';
import {
  Box,
  CheckCircle2,
  FileBarChart2,
  FileText,
  MessageSquarePlus,
  Send,
} from 'lucide-react';
import {
  DEMO_PROJECT,
  ISSUE_STATUS_META,
  STATUS_META,
  type ClarificationReason,
  type ComponentId,
  type CoordinationIssue,
  type EngineerDisposition,
  type IssueStatus,
  type ProjectComponent,
  type RouteId,
  type UserRole,
} from '../data/demoProject';
import {
  CLARIFICATION_REASONS,
  ENGINEER_DISPOSITIONS,
  formatCoordTuple,
  getWorkerArGuidance,
  type SummaryCounts,
} from '../utils/siteLogic';
import { KitchenPlanExtract } from './KitchenPlanExtract';

interface IssuesViewProps {
  components: ProjectComponent[];
  issues: CoordinationIssue[];
  counts: SummaryCounts;
  role: UserRole;
  selectedComponentId: ComponentId;
  onSelectComponent: (id: ComponentId) => void;
  onSwitchRole: (role: UserRole) => void;
  onCreateClarification: (input: {
    component: ProjectComponent;
    topic: string;
    message: string;
    reason?: ClarificationReason;
    sourceLabel?: string;
  }) => CoordinationIssue;
  onRespondToIssue: (
    issueId: string,
    input: {
      disposition: EngineerDisposition;
      response: string;
      status: IssueStatus;
    },
  ) => void;
  onUpdateIssueStatus: (issueId: string, status: IssueStatus) => void;
  onNavigate: (route: RouteId, focusComponentId?: ComponentId) => void;
}

const DISPOSITION_SUGGESTED_STATUS: Record<EngineerDisposition, IssueStatus> = {
  'Clarification provided': 'Resolved',
  'Site recheck requested': 'In review',
  'Escalated for design review': 'In review',
};

const SEVERITY_CLASS: Record<'High' | 'Medium' | 'Low', string> = {
  High: 'text-[#F87171]',
  Medium: 'text-[#FBBF24]',
  Low: 'text-[#A1AAB8]',
};

export function IssuesView({
  components,
  issues,
  counts,
  role,
  selectedComponentId,
  onSelectComponent,
  onSwitchRole,
  onCreateClarification,
  onRespondToIssue,
  onUpdateIssueStatus,
  onNavigate,
}: IssuesViewProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | IssueStatus>('All');
  const [activeIssueId, setActiveIssueId] = useState<string>(issues[0]?.id ?? '');

  // Site Engineer clarification request form state
  const [reqComponentId, setReqComponentId] = useState<ComponentId>(selectedComponentId);
  const [reqReason, setReqReason] = useState<ClarificationReason>('Position differs');
  const [reqNote, setReqNote] = useState('');
  const [reqError, setReqError] = useState<string | null>(null);
  const [reqConfirmed, setReqConfirmed] = useState<CoordinationIssue | null>(null);

  // Design Engineer response form state
  const [disposition, setDisposition] = useState<EngineerDisposition>('Clarification provided');
  const [responseText, setResponseText] = useState('');
  const [responseStatus, setResponseStatus] = useState<IssueStatus>('Resolved');
  const [responseError, setResponseError] = useState<string | null>(null);
  const [responseSavedId, setResponseSavedId] = useState<string | null>(null);

  const visible =
    statusFilter === 'All' ? issues : issues.filter((i) => i.status === statusFilter);

  const activeIssue =
    visible.find((i) => i.id === activeIssueId) ??
    issues.find((i) => i.id === activeIssueId) ??
    visible[0] ??
    issues[0] ??
    null;

  const activeComponent = activeIssue
    ? components.find((c) => c.id === activeIssue.componentId) ?? components[0]
    : components[0];

  useEffect(() => {
    if (!activeIssue) return;
    setDisposition(activeIssue.engineerDisposition ?? 'Clarification provided');
    setResponseText(activeIssue.engineerResponse ?? '');
    setResponseStatus(
      activeIssue.engineerDisposition
        ? activeIssue.status
        : DISPOSITION_SUGGESTED_STATUS['Clarification provided'],
    );
    setResponseError(null);
    setResponseSavedId(null);
  }, [activeIssue?.id]);

  const handleSubmitClarification = (e: React.FormEvent) => {
    e.preventDefault();
    setReqError(null);
    if (!reqNote.trim()) {
      setReqError('Add a short note describing what needs clarification.');
      return;
    }
    const targetComp = components.find((c) => c.id === reqComponentId) ?? components[0];
    try {
      const created = onCreateClarification({
        component: targetComp,
        topic: `${reqReason} — ${targetComp.id}`,
        reason: reqReason,
        message: reqNote,
        sourceLabel: 'Site Engineer portal',
      });
      setReqConfirmed(created);
      setActiveIssueId(created.id);
      setReqNote('');
      setStatusFilter('All');
    } catch (err) {
      setReqError(err instanceof Error ? err.message : 'Unable to submit clarification.');
    }
  };

  const handleSubmitResponse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeIssue) return;
    setResponseError(null);
    if (!responseText.trim()) {
      setResponseError('Add a short response so the Site Engineer knows the next step.');
      return;
    }
    try {
      onRespondToIssue(activeIssue.id, {
        disposition,
        response: responseText,
        status: responseStatus,
      });
      setResponseSavedId(activeIssue.id);
    } catch (err) {
      setResponseError(err instanceof Error ? err.message : 'Unable to save response.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header + Local UI Role Switch */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono text-[#6B8FFF] font-medium">
            Local workflow · Role switch simulates Site ↔ Design handoff (no real auth)
          </div>
          <h1 className="mt-0.5 text-3xl font-semibold tracking-[-0.03em] text-[#F5F7FA]">
            Issues & Clarifications
          </h1>
          <p className="mt-1 text-sm text-[#A1AAB8]">
            {role === 'Site Engineer'
              ? 'Site Engineer view: inspect assigned guidance, raise clarification requests, and read engineer responses.'
              : 'Design Engineer view: review all issues with drawing context, record dispositions, and update statuses.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Issues workflow role"
            className="inline-flex items-center p-0.5 bg-[#0D1018]/90 border border-white/[0.09] rounded-md"
          >
            {(['Site Engineer', 'Design Engineer'] as UserRole[]).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => onSwitchRole(opt)}
                className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer whitespace-nowrap transition-colors ${
                  role === opt ? 'bg-[#2E5CFF] text-white' : 'text-[#A1AAB8] hover:text-[#F5F7FA]'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#A1AAB8] bg-[#0D1018]/90 border border-white/[0.09] rounded-md hover:bg-white/[0.06] cursor-pointer whitespace-nowrap"
          >
            <FileBarChart2 className="w-3.5 h-3.5" />
            Open Report
          </button>
        </div>
      </div>

      {/* SITE ENGINEER VIEW */}
      {role === 'Site Engineer' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left: Assigned project & component guidance + Issues list */}
          <div className="xl:col-span-7 space-y-5">
            <section className="bg-[#0D1018]/90 border border-white/[0.09] rounded-lg p-5 space-y-4 shadow-[0_16px_40px_rgba(0,0,0,0.32)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
                <div>
                  <div className="text-[11px] font-mono text-[#6B7587]">ASSIGNED PROJECT</div>
                  <h2 className="text-sm font-semibold text-[#F5F7FA]">
                    {DEMO_PROJECT.name} · {DEMO_PROJECT.block} · {DEMO_PROJECT.unit} · {DEMO_PROJECT.space}
                  </h2>
                </div>
                <span className="font-mono text-[11px] text-[#6B8FFF]">{DEMO_PROJECT.sheetPackage}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {components.map((c) => {
                  const sMeta = STATUS_META[c.status];
                  const selected = reqComponentId === c.id;
                  return (
                    <div
                      key={c.id}
                      onClick={() => {
                        setReqComponentId(c.id);
                        onSelectComponent(c.id);
                      }}
                      className={`p-3 rounded-md border cursor-pointer transition-colors space-y-1.5 ${
                        selected
                          ? 'border-[#2E5CFF] bg-[#2E5CFF]/12'
                          : 'border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-sm font-semibold text-[#F5F7FA]">{c.id}</span>
                        <span className={`text-[10px] font-medium ${sMeta.textClass}`}>
                          {sMeta.shortLabel}
                        </span>
                      </div>
                      <div className="text-[11px] font-medium text-[#F5F7FA]">{c.name}</div>
                      <div className="text-[10px] font-mono text-[#6B8FFF]">
                        P: {formatCoordTuple(c.plannedPosition)}
                      </div>
                      <p className="text-[11px] text-[#A1AAB8] leading-snug line-clamp-3">
                        {getWorkerArGuidance(c.id)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Site Engineer issue feed showing Design Engineer responses */}
            <section className="bg-[#0D1018]/90 border border-white/[0.09] rounded-lg overflow-hidden shadow-[0_16px_40px_rgba(0,0,0,0.32)]">
              <div className="px-5 py-3.5 border-b border-white/[0.08] bg-white/[0.03] flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-[#F5F7FA]">
                  Issue list ({issues.length})
                </h2>
                <span className="text-[11px] text-[#6B7587]">
                  Responses from Design Engineer appear directly below each item
                </span>
              </div>

              <ul className="divide-y divide-white/[0.06]">
                {issues.map((issue) => {
                  const iMeta = ISSUE_STATUS_META[issue.status];
                  return (
                    <li key={issue.id} className="p-5 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                            <span className="font-semibold text-[#F5F7FA]">{issue.id}</span>
                            <span className="text-[#94A3B8]">·</span>
                            <span className="text-[#6B8FFF] font-semibold">{issue.componentId}</span>
                            <span className="text-[#94A3B8]">·</span>
                            <span className={SEVERITY_CLASS[issue.severity]}>{issue.severity}</span>
                            {issue.reason && (
                              <>
                                <span className="text-[#94A3B8]">·</span>
                                <span className="font-sans text-[11px] text-[#A1AAB8]">
                                  {issue.reason}
                                </span>
                              </>
                            )}
                          </div>
                          <div className="text-sm font-semibold text-[#F5F7FA]">{issue.title}</div>
                          <p className="text-xs text-[#A1AAB8] leading-relaxed">{issue.summary}</p>
                          <p className="text-xs text-[#6B7587]">
                            <span className="font-medium text-[#F5F7FA]">Required action: </span>
                            {issue.nextAction}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 px-2.5 py-1 text-[11px] font-medium rounded border whitespace-nowrap ${iMeta.textClass} ${iMeta.bgClass} ${iMeta.borderClass}`}
                        >
                          {issue.status}
                        </span>
                      </div>

                      {issue.engineerDisposition && (
                        <div className="rounded-md border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-3.5 py-2.5 text-xs space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-[#BAE6FD]">
                              Design Engineer response: {issue.engineerDisposition}
                            </span>
                            <span className="text-[10px] font-mono text-[#67E8F9]">
                              {issue.engineerRespondedLabel ?? 'Demo response'}
                            </span>
                          </div>
                          <p className="text-[#BAE6FD] leading-relaxed">{issue.engineerResponse}</p>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>

          {/* Right: Create Clarification Request Form */}
          <aside className="xl:col-span-5 bg-[#0D1018]/90 border border-white/[0.09] rounded-lg p-5 space-y-4 shadow-[0_16px_40px_rgba(0,0,0,0.32)]">
            <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3">
              <MessageSquarePlus className="w-4 h-4 text-[#6B8FFF]" />
              <h2 className="text-sm font-semibold text-[#F5F7FA]">Create clarification request</h2>
            </div>

            <form onSubmit={handleSubmitClarification} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#A1AAB8] mb-1.5">
                  Linked component
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {components.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setReqComponentId(c.id)}
                      className={`py-2 px-2 rounded-md border text-center cursor-pointer transition-colors ${
                        reqComponentId === c.id
                          ? 'bg-[#2E5CFF] text-white border-[#2E5CFF]'
                          : 'bg-white/[0.03] text-[#A1AAB8] border-white/[0.08] hover:border-white/[0.14]'
                      }`}
                    >
                      <div className="font-mono text-xs font-semibold">{c.id}</div>
                      <div
                        className={`text-[10px] ${
                          reqComponentId === c.id ? 'text-[#CBD5E1]' : 'text-[#6B7587]'
                        }`}
                      >
                        {c.discipline}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="site-reason" className="block text-xs font-medium text-[#A1AAB8] mb-1.5">
                  Reason
                </label>
                <select
                  id="site-reason"
                  value={reqReason}
                  onChange={(e) => setReqReason(e.target.value as ClarificationReason)}
                  className="w-full px-3 py-2 text-xs text-[#F5F7FA] bg-[#0D1018] border border-white/[0.14] rounded-md focus:outline-none focus:border-[#2E5CFF]"
                >
                  {CLARIFICATION_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="site-note" className="block text-xs font-medium text-[#A1AAB8] mb-1.5">
                  Short note
                </label>
                <textarea
                  id="site-note"
                  rows={4}
                  value={reqNote}
                  onChange={(e) => setReqNote(e.target.value)}
                  placeholder={`Describe what you observe at ${reqComponentId} and what confirmation is needed...`}
                  className="w-full px-3 py-2 text-xs text-[#F5F7FA] border border-white/[0.14] rounded-md focus:outline-none focus:border-[#2E5CFF]"
                />
              </div>

              {reqError && (
                <p className="text-xs text-[#F87171]" role="alert">
                  {reqError}
                </p>
              )}

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-xs font-medium text-white bg-[#101722] rounded-md hover:bg-[#1E47E6] cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Submit clarification request
              </button>
            </form>

            {reqConfirmed && (
              <div
                role="status"
                className="rounded-md border border-[#4ADE80]/30 bg-[#4ADE80]/10 p-3.5 text-xs space-y-2"
              >
                <div className="flex items-start gap-2 text-[#86EFAC]">
                  <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">
                      Request added locally ({reqConfirmed.id})
                    </div>
                    <p className="mt-0.5 text-[#BBF7D0]">
                      Visible now in the issue list and ready for review in the Design Engineer view.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onSwitchRole('Design Engineer')}
                  className="px-3 py-1.5 text-[11px] font-medium text-white bg-[#101722] rounded hover:bg-[#1E47E6] cursor-pointer"
                >
                  Switch to Design Engineer
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* DESIGN ENGINEER VIEW */}
      {role === 'Design Engineer' && (
        <div className="space-y-4">
          {/* Status filter tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1 p-1 bg-[#0D1018]/90 border border-white/[0.09] rounded-md">
              {(
                [
                  { id: 'All', label: `All (${issues.length})` },
                  { id: 'Open', label: `Open (${counts.openIssues})` },
                  { id: 'In review', label: `In review (${counts.inReviewIssues})` },
                  { id: 'Resolved', label: `Resolved (${counts.resolvedIssues})` },
                ] as Array<{ id: 'All' | IssueStatus; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                    statusFilter === tab.id ? 'bg-[#2E5CFF] text-white' : 'text-[#A1AAB8] hover:bg-white/[0.08]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-[#6B7587]">
              Select any issue to review planned/observed details and send a response.
            </span>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Left: All issues list */}
            <section className="xl:col-span-6 bg-[#0D1018]/90 border border-white/[0.09] rounded-lg overflow-hidden shadow-[0_16px_40px_rgba(0,0,0,0.32)]">
              {visible.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#6B7587]">
                  No issues match the selected filter.
                </div>
              ) : (
                <ul className="divide-y divide-white/[0.06]">
                  {visible.map((issue) => {
                    const iMeta = ISSUE_STATUS_META[issue.status];
                    const selected = activeIssue?.id === issue.id;
                    return (
                      <li
                        key={issue.id}
                        onClick={() => {
                          setActiveIssueId(issue.id);
                          onSelectComponent(issue.componentId);
                        }}
                        className={`p-4 cursor-pointer transition-colors space-y-1.5 ${
                          selected ? 'bg-[#2E5CFF]/12' : 'hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs font-mono">
                            <span className="font-semibold text-[#F5F7FA]">{issue.id}</span>
                            <span className="text-[#94A3B8]">·</span>
                            <span className="font-semibold text-[#6B8FFF]">{issue.componentId}</span>
                            <span className="text-[#94A3B8]">·</span>
                            <span className={SEVERITY_CLASS[issue.severity]}>{issue.severity}</span>
                          </div>
                          <span
                            className={`px-2 py-0.5 text-[11px] font-medium rounded border whitespace-nowrap ${iMeta.textClass} ${iMeta.bgClass} ${iMeta.borderClass}`}
                          >
                            {issue.status}
                          </span>
                        </div>
                        <div className="text-sm font-medium text-[#F5F7FA]">{issue.title}</div>
                        <p className="text-xs text-[#A1AAB8] leading-relaxed">{issue.summary}</p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#6B7587]">
                          {issue.reason && <span>Reason: {issue.reason}</span>}
                          <span>Required: {issue.nextAction}</span>
                        </div>
                        {issue.engineerDisposition && (
                          <div className="text-[11px] font-medium text-[#BAE6FD] pt-0.5">
                            Responded: {issue.engineerDisposition}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Right: Selected issue detail, sample drawing/3D context, and Engineer Response Form */}
            {activeIssue && (
              <aside className="xl:col-span-6 bg-[#0D1018]/90 border border-white/[0.09] rounded-lg p-5 space-y-4 shadow-[0_16px_40px_rgba(0,0,0,0.32)]">
                <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs font-mono">
                      <span className="font-semibold text-[#F5F7FA]">{activeIssue.id}</span>
                      <span className="text-[#94A3B8]">·</span>
                      <span className="font-semibold text-[#6B8FFF]">{activeIssue.componentId}</span>
                      <span className="text-[#94A3B8]">·</span>
                      <span className={SEVERITY_CLASS[activeIssue.severity]}>
                        Priority: {activeIssue.severity}
                      </span>
                    </div>
                    <h2 className="mt-1 text-base font-semibold text-[#F5F7FA]">
                      {activeIssue.title}
                    </h2>
                    <p className="mt-1 text-xs text-[#A1AAB8] leading-relaxed">
                      {activeIssue.summary}
                    </p>
                  </div>

                  <div className="shrink-0">
                    <label htmlFor={`de-quick-status-${activeIssue.id}`} className="sr-only">
                      Quick status update
                    </label>
                    <select
                      id={`de-quick-status-${activeIssue.id}`}
                      value={activeIssue.status}
                      onChange={(e) => {
                        const next = e.target.value as IssueStatus;
                        onUpdateIssueStatus(activeIssue.id, next);
                        setResponseStatus(next);
                      }}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded border cursor-pointer ${ISSUE_STATUS_META[activeIssue.status].textClass} ${ISSUE_STATUS_META[activeIssue.status].bgClass} ${ISSUE_STATUS_META[activeIssue.status].borderClass}`}
                    >
                      <option value="Open">Open</option>
                      <option value="In review">In review</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>
                </div>

                {/* Planned / Observed demo details + Sample drawing/3D context */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                  <div className="space-y-2 text-xs bg-white/[0.03] border border-white/[0.08] rounded-md p-3">
                    <div className="font-semibold text-[#F5F7FA]">
                      {activeComponent.id} · {activeComponent.name}
                    </div>
                    <div className="space-y-1 font-mono tabular-nums text-[11px]">
                      <div className="flex justify-between gap-2">
                        <span className="font-sans text-[#6B7587]">Planned</span>
                        <span className="text-[#6B8FFF] font-medium">
                          {formatCoordTuple(activeComponent.plannedPosition)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="font-sans text-[#6B7587]">Observed</span>
                        <span className="text-[#F5F7FA]">
                          {formatCoordTuple(activeComponent.observedPosition)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="font-sans text-[#6B7587]">Variance</span>
                        <span className="font-medium text-[#F5F7FA]">
                          {activeComponent.deviationLabel}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="font-sans text-[#6B7587]">Tolerance</span>
                        <span className="text-[#A1AAB8]">
                          {activeComponent.demoToleranceMm !== null
                            ? `${activeComponent.demoToleranceMm} mm (demo)`
                            : 'Pending inspection'}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => onNavigate('drawing', activeComponent.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#6B8FFF] bg-[#0D1018]/90 border border-white/[0.09] rounded hover:bg-[#2E5CFF]/12 cursor-pointer"
                      >
                        <FileText className="w-3 h-3" />
                        Drawing
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('model3d', activeComponent.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#6B8FFF] bg-[#0D1018]/90 border border-white/[0.09] rounded hover:bg-[#2E5CFF]/12 cursor-pointer"
                      >
                        <Box className="w-3 h-3" />
                        3D Model
                      </button>
                    </div>
                  </div>

                  <div>
                    <KitchenPlanExtract highlightId={activeComponent.id} compact />
                    <div className="mt-1 text-[10px] font-mono text-[#6B7587] text-center">
                      Sample drawing extract · {activeComponent.sheetRef}
                    </div>
                  </div>
                </div>

                {/* Engineer response form */}
                <form
                  onSubmit={handleSubmitResponse}
                  className="border-t border-white/[0.08] pt-4 space-y-3"
                >
                  <div className="text-xs font-semibold text-[#F5F7FA]">
                    Responsible engineer response
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="de-disposition"
                        className="block text-[11px] font-medium text-[#A1AAB8] mb-1"
                      >
                        Disposition
                      </label>
                      <select
                        id="de-disposition"
                        value={disposition}
                        onChange={(e) => {
                          const nextDisp = e.target.value as EngineerDisposition;
                          setDisposition(nextDisp);
                          setResponseStatus(DISPOSITION_SUGGESTED_STATUS[nextDisp]);
                        }}
                        className="w-full px-2.5 py-1.5 text-xs text-[#F5F7FA] bg-[#0D1018] border border-white/[0.14] rounded-md focus:outline-none focus:border-[#2E5CFF]"
                      >
                        {ENGINEER_DISPOSITIONS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="de-status"
                        className="block text-[11px] font-medium text-[#A1AAB8] mb-1"
                      >
                        Updated status
                      </label>
                      <select
                        id="de-status"
                        value={responseStatus}
                        onChange={(e) => setResponseStatus(e.target.value as IssueStatus)}
                        className="w-full px-2.5 py-1.5 text-xs text-[#F5F7FA] bg-[#0D1018] border border-white/[0.14] rounded-md focus:outline-none focus:border-[#2E5CFF]"
                      >
                        <option value="Open">Open</option>
                        <option value="In review">In review</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="de-response"
                      className="block text-[11px] font-medium text-[#A1AAB8] mb-1"
                    >
                      Response to Site Engineer
                    </label>
                    <textarea
                      id="de-response"
                      rows={3}
                      value={responseText}
                      onChange={(e) => setResponseText(e.target.value)}
                      placeholder="Provide clear guidance, confirmation, or recheck instruction..."
                      className="w-full px-3 py-2 text-xs text-[#F5F7FA] border border-white/[0.14] rounded-md focus:outline-none focus:border-[#2E5CFF]"
                    />
                  </div>

                  {responseError && (
                    <p className="text-xs text-[#F87171]" role="alert">
                      {responseError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#101722] rounded-md hover:bg-[#1E47E6] cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Save response & update status
                    </button>
                    <button
                      type="button"
                      onClick={() => onSwitchRole('Site Engineer')}
                      className="px-3 py-2 text-xs font-medium text-[#A1AAB8] border border-white/[0.08] rounded-md hover:bg-white/[0.06] cursor-pointer"
                    >
                      View as Site Engineer
                    </button>
                  </div>

                  {responseSavedId === activeIssue.id && (
                    <p className="inline-flex items-start gap-1.5 text-xs text-[#4ADE80]" role="status">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        Response saved for <span className="font-mono font-semibold">{activeIssue.id}</span> and synced to the Site Engineer view and Report.
                      </span>
                    </p>
                  )}
                </form>
              </aside>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
