import {
  DEMO_REPORT_DATE_LABEL,
  DEMO_REPORT_DISCLAIMER,
  DEMO_REPORT_ID,
  type ActivityEntry,
  type ClarificationReason,
  type ComponentId,
  type ComponentStatus,
  type CoordinationIssue,
  type Discipline,
  type EngineerDisposition,
  type IssueStatus,
  type ProjectComponent,
  type RoomCoord,
  type UserRole,
} from '../data/demoProject';

export const CLARIFICATION_REASONS: ClarificationReason[] = [
  'Position differs',
  'Drawing unclear',
  'Cannot verify on site',
  'Potential clash',
];

export const ENGINEER_DISPOSITIONS: EngineerDisposition[] = [
  'Clarification provided',
  'Site recheck requested',
  'Escalated for design review',
];

export type ComponentFilter = 'all' | ComponentStatus;

export type DisciplineFilters = Record<Discipline, boolean>;

export interface SummaryCounts {
  totalComponents: number;
  deviations: number;
  withinDemoTolerance: number;
  requiresInspection: number;
  openIssues: number;
  inReviewIssues: number;
  resolvedIssues: number;
}

export function computeSummaryCounts(
  components: ProjectComponent[],
  issues: CoordinationIssue[],
): SummaryCounts {
  let deviations = 0;
  let withinDemoTolerance = 0;
  let requiresInspection = 0;

  for (const c of components) {
    if (c.status === 'deviation') deviations += 1;
    else if (c.status === 'within_demo_tolerance') withinDemoTolerance += 1;
    else if (c.status === 'requires_inspection') requiresInspection += 1;
  }

  return {
    totalComponents: components.length,
    deviations,
    withinDemoTolerance,
    requiresInspection,
    openIssues: issues.filter((i) => i.status === 'Open').length,
    inReviewIssues: issues.filter((i) => i.status === 'In review').length,
    resolvedIssues: issues.filter((i) => i.status === 'Resolved').length,
  };
}

export function filterComponents(
  components: ProjectComponent[],
  statusFilter: ComponentFilter,
  disciplines?: DisciplineFilters,
): ProjectComponent[] {
  return components.filter((c) => {
    const matchStatus = statusFilter === 'all' || c.status === statusFilter;
    const matchDiscipline = !disciplines || disciplines[c.discipline];
    return matchStatus && matchDiscipline;
  });
}

export function computeDistanceMm(a: RoomCoord, b: RoomCoord): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.round(Math.sqrt(dx * dx + dy * dy + dz * dz) * 1000);
}

export function formatCoordTuple(coord: RoomCoord | null): string {
  if (!coord) return 'Unknown (unobserved)';
  return `(${coord.x.toFixed(2)}, ${coord.y.toFixed(2)}, ${coord.z.toFixed(2)}) m`;
}

export function getRoleNextAction(component: ProjectComponent, role: UserRole): string {
  return role === 'Site Engineer'
    ? component.siteEngineerAction
    : component.designEngineerAction;
}

export function cycleIssueStatus(status: IssueStatus): IssueStatus {
  if (status === 'Open') return 'In review';
  if (status === 'In review') return 'Resolved';
  return 'Open';
}

export function createIssueRecord(
  existing: CoordinationIssue[],
  input: {
    component: ProjectComponent;
    title: string;
    owner: string;
    nextAction: string;
    role: UserRole;
  },
): { issue: CoordinationIssue; activity: ActivityEntry } {
  const cleanTitle = input.title.trim();
  const cleanNext = input.nextAction.trim();
  if (!cleanTitle) throw new Error('Issue title is required.');
  if (!cleanNext) throw new Error('Next action is required.');

  const num = String(existing.length + 1).padStart(2, '0');
  const id = `ISS-204-${num}`;
  const timestamp = 'Illustrative · Just now';

  const issue: CoordinationIssue = {
    id,
    componentId: input.component.id,
    title: cleanTitle,
    discipline: input.component.discipline,
    severity: input.component.status === 'deviation' ? 'High' : 'Medium',
    status: 'Open',
    owner: input.owner.trim() || 'Coordination team',
    createdLabel: timestamp,
    summary: `Planned ${formatCoordTuple(input.component.plannedPosition)} vs. observed ${formatCoordTuple(input.component.observedPosition)}.`,
    nextAction: cleanNext,
  };

  const activity: ActivityEntry = {
    id: `act-iss-${existing.length + 1}-${input.component.id}`,
    timestamp,
    title: `Issue ${id} created for ${input.component.id}`,
    detail: cleanTitle,
    relatedComponentId: input.component.id,
    role: input.role,
    simulated: true,
  };

  return { issue, activity };
}

export function createFieldCheckEntry(
  component: ProjectComponent,
  note: string,
  role: UserRole,
  count: number,
): ActivityEntry {
  return {
    id: `act-field-${count + 1}-${component.id}`,
    timestamp: 'Illustrative · Field AR',
    title: `Simulated field check logged (${component.id})`,
    detail:
      note.trim() ||
      `Logged ${role} guidance check for ${component.name} (${component.deviationLabel}).`,
    relatedComponentId: component.id,
    role,
    simulated: true,
  };
}

export function roomToWorldCoords(
  coord: RoomCoord,
  widthM = 4.2,
  depthM = 3.6,
): [number, number, number] {
  // SW interior floor corner (0,0,0) -> Three.js centered room:
  // X east [-widthM/2 .. +widthM/2], Y up [0 .. heightM], Z north [+depthM/2 .. -depthM/2]
  return [coord.x - widthM / 2, coord.y, depthM / 2 - coord.z];
}

export function buildCompactIssueSummary(
  projectName: string,
  components: ProjectComponent[],
  issues: CoordinationIssue[],
): string {
  const counts = computeSummaryCounts(components, issues);
  const lines = [
    `AERIA LABS — ${DEMO_REPORT_ID} (${DEMO_REPORT_DATE_LABEL})`,
    `${projectName} · Block B · Unit 204 · Kitchen`,
    `Findings: ${counts.totalComponents} tracked | ${counts.deviations} deviation | ${counts.withinDemoTolerance} within demo tolerance | ${counts.requiresInspection} requires inspection`,
    `Issues: ${counts.openIssues} open | ${counts.inReviewIssues} in review | ${counts.resolvedIssues} resolved`,
    '',
    ...issues.map((i) => {
      const resp = i.engineerDisposition
        ? ` | Response: ${i.engineerDisposition}${i.engineerResponse ? ` — ${i.engineerResponse}` : ''}`
        : '';
      return `• ${i.id} [${i.status} / ${i.severity}] ${i.componentId}: ${i.title}${resp}`;
    }),
    '',
    DEMO_REPORT_DISCLAIMER,
  ];
  return lines.join('\n');
}

export function buildReportText(
  projectName: string,
  role: UserRole,
  components: ProjectComponent[],
  issues: CoordinationIssue[],
): string {
  const counts = computeSummaryCounts(components, issues);
  const lines: string[] = [
    `AERIA LABS — Site Verification Report (${DEMO_REPORT_ID})`,
    `Date: ${DEMO_REPORT_DATE_LABEL}`,
    `Project: ${projectName} / Block B / Unit 204 / Kitchen (Bengaluru)`,
    `Prepared for perspective: ${role}`,
    `Coordinate system: Origin at south-west interior floor corner; X east, Y up, Z north`,
    `Disclaimer: ${DEMO_REPORT_DISCLAIMER}`,
    ``,
    `Summary: ${counts.totalComponents} components · ${counts.deviations} deviation · ${counts.withinDemoTolerance} within demo tolerance · ${counts.requiresInspection} requires inspection`,
    `Issues: ${counts.openIssues} open · ${counts.inReviewIssues} in review · ${counts.resolvedIssues} resolved`,
    ``,
    `Components:`,
    ...components.map(
      (c) =>
        `- ${c.id} (${c.discipline} · ${c.name}): Planned ${formatCoordTuple(c.plannedPosition)} | Observed ${formatCoordTuple(c.observedPosition)} | ${c.deviationLabel} | Status: ${c.status}`,
    ),
    ``,
    `Issues:`,
    ...issues.map((i) => {
      const responseNote = i.engineerDisposition
        ? ` | Engineer response: ${i.engineerDisposition}${i.engineerResponse ? ` — ${i.engineerResponse}` : ''}`
        : '';
      return `- ${i.id} [${i.status}] (${i.componentId} · ${i.severity} · ${i.owner}): ${i.title} — Next: ${i.nextAction}${responseNote}`;
    }),
  ];
  return lines.join('\n');
}

export function getComponentById(
  components: ProjectComponent[],
  id: ComponentId,
): ProjectComponent {
  return components.find((c) => c.id === id) ?? components[0];
}

export function getWorkerArGuidance(id: ComponentId): string {
  switch (id) {
    case 'E-03':
      return 'The approved demo drawing places socket E-03 at the marked position. The illustrative site observation is 180 mm east of the planned point. Do not relocate the installation without confirmation from the responsible engineer.';
    case 'P-02':
      return 'The illustrative observed point is approximately 22 mm from the planned location and is within the configured demo threshold. This is not a code approval.';
    case 'H-01':
      return 'The exhaust sleeve is not sufficiently visible in the sample capture. Obtain a clearer view or ask the responsible engineer to verify it.';
  }
}

export function getReadableElevation(coord: RoomCoord): string {
  return `${coord.y.toFixed(2)} m above FFL · ${coord.x.toFixed(2)} m east · ${coord.z.toFixed(2)} m north`;
}

export function createClarificationIssue(
  existing: CoordinationIssue[],
  input: {
    component: ProjectComponent;
    topic: string;
    message: string;
    reason?: ClarificationReason;
    senderName?: string;
    sourceLabel?: string;
  },
): { issue: CoordinationIssue; activity: ActivityEntry } {
  const cleanTopic = input.topic.trim() || `${input.reason ?? 'Clarification requested'} (${input.component.id})`;
  const cleanMessage = input.message.trim();
  if (!cleanMessage) throw new Error('Please enter a short note for the clarification request.');

  const { issue, activity } = createIssueRecord(existing, {
    component: input.component,
    title: cleanTopic,
    owner: 'Design Engineer',
    nextAction: cleanMessage,
    role: 'Site Engineer',
  });

  issue.reason = input.reason;
  issue.raisedBy = 'Site Engineer';

  const sender = input.senderName?.trim();
  const source = input.sourceLabel ?? 'Site Engineer portal';
  issue.summary = `${sender ? `From ${sender}` : 'Submitted by Site Engineer'} via ${source}${input.reason ? ` (${input.reason})` : ''}. Planned ${formatCoordTuple(input.component.plannedPosition)} vs. observed ${formatCoordTuple(input.component.observedPosition)}.`;

  return {
    issue,
    activity: {
      ...activity,
      title: `Clarification ${issue.id} sent for ${input.component.id}`,
      detail: `${cleanTopic} — routed to Design Engineer view.`,
    },
  };
}

export function applyEngineerResponse(
  issue: CoordinationIssue,
  input: {
    disposition: EngineerDisposition;
    response: string;
    status: IssueStatus;
  },
): { issue: CoordinationIssue; activity: ActivityEntry } {
  const cleanResponse = input.response.trim();
  if (!cleanResponse) throw new Error('Please enter a brief response for the Site Engineer.');

  const updated: CoordinationIssue = {
    ...issue,
    status: input.status,
    engineerDisposition: input.disposition,
    engineerResponse: cleanResponse,
    engineerRespondedLabel: 'Demo response · Design Engineer',
  };

  const activity: ActivityEntry = {
    id: `act-resp-${issue.id}-${Date.now()}`,
    timestamp: 'Illustrative · Just now',
    title: `${issue.id} response: ${input.disposition}`,
    detail: `${issue.componentId} marked ${input.status} — "${cleanResponse}"`,
    relatedComponentId: issue.componentId,
    role: 'Design Engineer',
    simulated: true,
  };

  return { issue: updated, activity };
}

export function clampPresenterStepIndex(index: number, totalSteps: number): number {
  if (totalSteps <= 0) return 0;
  if (index < 0) return 0;
  if (index >= totalSteps) return totalSteps - 1;
  return index;
}

export function getNextPresenterIndex(current: number, totalSteps: number): number {
  return clampPresenterStepIndex(current + 1, totalSteps);
}

export function getPrevPresenterIndex(current: number, totalSteps: number): number {
  return clampPresenterStepIndex(current - 1, totalSteps);
}

export function createResetDemoFilters(): DisciplineFilters {
  return {
    Electrical: true,
    Plumbing: true,
    HVAC: true,
  };
}
