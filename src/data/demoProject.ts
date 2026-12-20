import rawDemo from './demoProject.json';

export type RouteId =
  | 'overview'
  | 'projects'
  | 'drawing'
  | 'model3d'
  | 'verification'
  | 'ar'
  | 'issues'
  | 'reports'
  | 'notes';

export type UserRole = 'Site Engineer' | 'Design Engineer';

export type Discipline = 'Electrical' | 'Plumbing' | 'HVAC';

export type ComponentId = 'E-03' | 'P-02' | 'H-01';

export type ComponentStatus =
  | 'deviation'
  | 'within_demo_tolerance'
  | 'requires_inspection';

export type IssueStatus = 'Open' | 'In review' | 'Resolved';

export type ClarificationReason =
  | 'Position differs'
  | 'Drawing unclear'
  | 'Cannot verify on site'
  | 'Potential clash';

export type EngineerDisposition =
  | 'Clarification provided'
  | 'Site recheck requested'
  | 'Escalated for design review';

export type CameraPresetId = 'isometric' | 'northEastWall' | 'northWestWall' | 'eastWall';

export interface RoomCoord {
  /** East from south-west interior floor corner (0 to 4.20 m) */
  x: number;
  /** Up from finished floor level (0 to 2.80 m) */
  y: number;
  /** North from south-west interior floor corner (0 to 3.60 m) */
  z: number;
}

export interface ProjectComponent {
  id: ComponentId;
  name: string;
  discipline: Discipline;
  type: string;
  sheetRef: string;
  wallLabel: string;
  plannedPosition: RoomCoord;
  observedPosition: RoomCoord | null;
  deviationMm: number | null;
  deviationLabel: string;
  demoToleranceMm: number | null;
  status: ComponentStatus;
  explanation: string;
  siteEngineerAction: string;
  designEngineerAction: string;
  cameraPreset: CameraPresetId;
  arAnchor: {
    xPct: number;
    yPct: number;
    plannedXPct: number;
    plannedYPct: number;
  };
}

export interface CoordinationIssue {
  id: string;
  componentId: ComponentId;
  title: string;
  discipline: Discipline;
  severity: 'High' | 'Medium' | 'Low';
  status: IssueStatus;
  owner: string;
  createdLabel: string;
  summary: string;
  nextAction: string;
  reason?: ClarificationReason;
  raisedBy?: UserRole;
  engineerDisposition?: EngineerDisposition;
  engineerResponse?: string;
  engineerRespondedLabel?: string;
}

export interface ActivityEntry {
  id: string;
  timestamp: string;
  title: string;
  detail: string;
  relatedComponentId?: ComponentId;
  role: UserRole;
  simulated: true;
}

export interface InactiveSampleProject {
  id: string;
  name: string;
  subtitle: string;
  location: string;
  discipline: string;
  previewNote: string;
  includedScope: string[];
}

export const DEMO_PROJECT = rawDemo.project;

export const INITIAL_COMPONENTS: ProjectComponent[] = rawDemo.components.map((c) => ({
  id: c.id as ComponentId,
  name: c.name,
  discipline: c.discipline as Discipline,
  type: c.type,
  sheetRef: c.sheetRef,
  wallLabel: c.wallLabel,
  plannedPosition: c.plannedPosition,
  observedPosition: c.observedPosition,
  deviationMm: c.deviationMm,
  deviationLabel: c.deviationLabel,
  demoToleranceMm: c.demoToleranceMm,
  status: c.status as ComponentStatus,
  explanation: c.explanation,
  siteEngineerAction: c.siteEngineerAction,
  designEngineerAction: c.designEngineerAction,
  cameraPreset: c.cameraPreset as CameraPresetId,
  arAnchor: c.arAnchor,
}));

export const DEMO_REPORT_ID = 'AERIA-SV-204-001';
export const DEMO_REPORT_DATE_LABEL = 'Demo report';
export const DEMO_REPORT_DISCLAIMER =
  'Illustrative demonstration data. Not a certified inspection, survey or engineering approval.';

export const INITIAL_ISSUES: CoordinationIssue[] = rawDemo.issues.map((i) => ({
  id: i.id,
  componentId: i.componentId as ComponentId,
  title: i.title,
  discipline: i.discipline as Discipline,
  severity: i.severity as 'High' | 'Medium' | 'Low',
  status: i.status as IssueStatus,
  owner: i.owner,
  createdLabel: i.createdLabel,
  summary: i.summary,
  nextAction: i.nextAction,
  reason: ('reason' in i ? i.reason : undefined) as ClarificationReason | undefined,
  raisedBy: ('raisedBy' in i ? i.raisedBy : undefined) as UserRole | undefined,
}));

export const INITIAL_ACTIVITY: ActivityEntry[] = [
  {
    id: 'act-4',
    timestamp: 'Illustrative · 10:42',
    title: 'Issue ISS-204-01 opened for E-03',
    detail: '180 mm east offset on north wall flagged against 50 mm demo tolerance.',
    relatedComponentId: 'E-03',
    role: 'Design Engineer',
    simulated: true,
  },
  {
    id: 'act-3',
    timestamp: 'Illustrative · 10:25',
    title: 'H-01 scheduled for inspection',
    detail: 'Observed position for East wall exhaust sleeve is unknown; assigned for site check.',
    relatedComponentId: 'H-01',
    role: 'Site Engineer',
    simulated: true,
  },
  {
    id: 'act-2',
    timestamp: 'Illustrative · 09:50',
    title: 'Demo geometry prepared',
    detail: 'Pre-authored 4.20 m × 3.60 m × 2.80 m kitchen model registered to SW floor corner origin.',
    role: 'Design Engineer',
    simulated: true,
  },
  {
    id: 'act-1',
    timestamp: 'Illustrative · 09:30',
    title: 'Drawing package loaded',
    detail: 'Embedded reference SVG sheet MEP-K204 · Rev B linked to Unit 204 Kitchen.',
    role: 'Design Engineer',
    simulated: true,
  },
];

export const SIMULATION_STEPS = [
  {
    id: 'sim-1',
    title: 'Drawing registration',
    description: 'Registers embedded sheet MEP-K204 · Rev B to the SW floor corner (0, 0, 0).',
    resultNote: 'Origin locked: X east, Y up, Z north.',
  },
  {
    id: 'sim-2',
    title: 'Geometry alignment',
    description: 'Places pre-authored room bounds (4.20 × 3.60 × 2.80 m) and design-intent points.',
    resultNote: 'E-03, P-02, and H-01 positioned.',
  },
  {
    id: 'sim-3',
    title: 'Observed comparison',
    description: 'Evaluates illustrative observed positions where available; leaves unknown positions unassumed.',
    resultNote: 'E-03: 180 mm · P-02: ≈ 22 mm · H-01: unknown.',
  },
  {
    id: 'sim-4',
    title: 'Decision summary',
    description: 'Applies 50 mm demo coordination rule and syncs open items to Issues and Reports.',
    resultNote: '1 deviation · 1 within demo tolerance · 1 requires inspection.',
  },
] as const;

export const INACTIVE_SAMPLE_PROJECTS: InactiveSampleProject[] = [
  {
    id: 'kaveri-terrace-l3',
    name: 'Kaveri Terrace Offices',
    subtitle: 'Level 3 · Break pantry',
    location: 'Bengaluru',
    discipline: 'Commercial interiors',
    previewNote:
      'Inactive sample preview. Interactive drawing, 3D geometry, verification, AR, issues, and report data are loaded only for Cedar Heights Residences.',
    includedScope: [
      'No CAD drawing or 3D geometry bundled in this concept demo',
      'Illustrative entry representing multi-project portfolio structure',
      'Open Cedar Heights Residences to inspect live local workflows',
    ],
  },
  {
    id: 'nandi-ridge-v12',
    name: 'Nandi Ridge Villas',
    subtitle: 'Villa 12 · Utility room',
    location: 'Bengaluru',
    discipline: 'Residential plumbing & HVAC',
    previewNote:
      'Inactive sample preview. Interactive drawing, 3D geometry, verification, AR, issues, and report data are loaded only for Cedar Heights Residences.',
    includedScope: [
      'No CAD drawing or 3D geometry bundled in this concept demo',
      'Illustrative entry representing multi-unit coordination',
      'Open Cedar Heights Residences to inspect live local workflows',
    ],
  },
];

export const STATUS_META: Record<
  ComponentStatus,
  {
    label: string;
    shortLabel: string;
    textClass: string;
    bgClass: string;
    borderClass: string;
    hex: string;
  }
> = {
  deviation: {
    label: 'Deviation',
    shortLabel: 'Deviation',
    textClass: 'text-[#F87171]',
    bgClass: 'bg-[#F87171]/12',
    borderClass: 'border-[#F87171]/30',
    hex: '#EF4444',
  },
  within_demo_tolerance: {
    label: 'Within demo tolerance',
    shortLabel: 'Within tolerance',
    textClass: 'text-[#4ADE80]',
    bgClass: 'bg-[#4ADE80]/12',
    borderClass: 'border-[#4ADE80]/30',
    hex: '#22C55E',
  },
  requires_inspection: {
    label: 'Requires inspection',
    shortLabel: 'Inspection',
    textClass: 'text-[#FBBF24]',
    bgClass: 'bg-[#FBBF24]/12',
    borderClass: 'border-[#FBBF24]/30',
    hex: '#F59E0B',
  },
};

export const ISSUE_STATUS_META: Record<
  IssueStatus,
  { textClass: string; bgClass: string; borderClass: string }
> = {
  Open: {
    textClass: 'text-[#F87171]',
    bgClass: 'bg-[#F87171]/12',
    borderClass: 'border-[#F87171]/30',
  },
  'In review': {
    textClass: 'text-[#FBBF24]',
    bgClass: 'bg-[#FBBF24]/12',
    borderClass: 'border-[#FBBF24]/30',
  },
  Resolved: {
    textClass: 'text-[#4ADE80]',
    bgClass: 'bg-[#4ADE80]/12',
    borderClass: 'border-[#4ADE80]/30',
  },
};
