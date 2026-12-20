import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Box,
  ChevronDown,
  ClipboardCheck,
  FileBarChart2,
  FileText,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  Menu,
  Play,
  RotateCcw,
  ScanLine,
  X,
} from 'lucide-react';
import {
  DEMO_PROJECT,
  INITIAL_ACTIVITY,
  INITIAL_COMPONENTS,
  INITIAL_ISSUES,
  type ActivityEntry,
  type CameraPresetId,
  type ClarificationReason,
  type ComponentId,
  type CoordinationIssue,
  type Discipline,
  type EngineerDisposition,
  type IssueStatus,
  type ProjectComponent,
  type RouteId,
  type UserRole,
} from './data/demoProject';
import { PRESENTER_STEPS } from './data/demoScripts';
import {
  DEFAULT_CAPTURE_TRANSFORM,
  type CaptureTransform,
  type WorkspaceViewMode,
} from './data/spatialModel';
import {
  applyEngineerResponse,
  clampPresenterStepIndex,
  computeSummaryCounts,
  createClarificationIssue,
  createFieldCheckEntry,
  createIssueRecord,
  createResetDemoFilters,
  getNextPresenterIndex,
  getPrevPresenterIndex,
  type DisciplineFilters,
} from './utils/siteLogic';
import { OverviewView } from './components/OverviewView';
import { ProjectsView } from './components/ProjectsView';
import { DrawingView } from './components/DrawingView';
import { Model3DView } from './components/Model3DView';
import { VerificationView } from './components/VerificationView';
import { ArPreviewView } from './components/ArPreviewView';
import { IssuesView } from './components/IssuesView';
import { ReportsView } from './components/ReportsView';
import { DemoNotesView } from './components/DemoNotesView';
import { PresenterBar } from './components/PresenterBar';
import { HelpDialog } from './components/HelpDialog';
import { AeriaLogo } from './components/AeriaLogo';

const PRIMARY_NAV: Array<{ id: RouteId; label: string; shortLabel: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', shortLabel: 'Overview', icon: LayoutDashboard },
  { id: 'drawing', label: 'Drawing Viewer', shortLabel: 'Drawing', icon: FileText },
  { id: 'model3d', label: '3D Site Model', shortLabel: '3D Model', icon: Box },
  { id: 'verification', label: 'Site Verification', shortLabel: 'Verify', icon: ClipboardCheck },
  { id: 'ar', label: 'Field AR', shortLabel: 'Field AR', icon: ScanLine },
  { id: 'issues', label: 'Issues', shortLabel: 'Issues', icon: AlertTriangle },
  { id: 'reports', label: 'Reports', shortLabel: 'Reports', icon: FileBarChart2 },
];

const MOBILE_NAV: Array<{ id: RouteId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'drawing', label: 'Drawing Viewer', icon: FileText },
  { id: 'model3d', label: '3D Site Model', icon: Box },
  { id: 'verification', label: 'Site Verification', icon: ClipboardCheck },
  { id: 'ar', label: 'Field AR', icon: ScanLine },
  { id: 'issues', label: 'Issues', icon: AlertTriangle },
  { id: 'reports', label: 'Reports', icon: FileBarChart2 },
  { id: 'notes', label: 'Demo Notes', icon: BookOpen },
];

function AeriaMark() {
  return <AeriaLogo className="w-[21px] h-[21px]" variant="dark" />;
}

export default function App() {
  const [route, setRoute] = useState<RouteId>('overview');
  const [role, setRole] = useState<UserRole>('Design Engineer');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [presenterMode, setPresenterMode] = useState(false);
  const [presenterStepIndex, setPresenterStepIndex] = useState(0);
  const [demoResetNotice, setDemoResetNotice] = useState(false);
  const [modelPresetRequest, setModelPresetRequest] = useState<{
    preset: CameraPresetId;
    id: number;
  }>({ preset: 'isometric', id: 0 });
  const [modelViewModeRequest, setModelViewModeRequest] = useState<{
    mode: WorkspaceViewMode;
    id: number;
  }>({ mode: 'reality', id: 0 });
  const [captureTransform, setCaptureTransform] = useState<CaptureTransform>(
    DEFAULT_CAPTURE_TRANSFORM,
  );
  const [selectedComponentId, setSelectedComponentId] = useState<ComponentId>('E-03');
  const [disciplines, setDisciplines] = useState<DisciplineFilters>(() =>
    createResetDemoFilters(),
  );
  const [components] = useState<ProjectComponent[]>(INITIAL_COMPONENTS);
  const [issues, setIssues] = useState<CoordinationIssue[]>(INITIAL_ISSUES);
  const [activities, setActivities] = useState<ActivityEntry[]>(INITIAL_ACTIVITY);

  const counts = useMemo(() => computeSummaryCounts(components, issues), [components, issues]);

  const applyPresenterStep = (rawIndex: number) => {
    const idx = clampPresenterStepIndex(rawIndex, PRESENTER_STEPS.length);
    const step = PRESENTER_STEPS[idx];
    setPresenterStepIndex(idx);
    setSelectedComponentId(step.focusComponentId);
    if (step.resetDisciplines) setDisciplines(createResetDemoFilters());
    if (step.roleHint) setRole(step.roleHint);
    if (step.cameraPreset) {
      setModelPresetRequest((prev) => ({ preset: step.cameraPreset!, id: prev.id + 1 }));
    }
    setRoute(step.route);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleStartPresenter = (stepIndex = 0) => {
    setPresenterMode(true);
    setHelpOpen(false);
    applyPresenterStep(stepIndex);
  };

  const handleResetDemo = () => {
    setIssues(INITIAL_ISSUES);
    setActivities(INITIAL_ACTIVITY);
    setSelectedComponentId('E-03');
    setDisciplines(createResetDemoFilters());
    setRole('Design Engineer');
    setCaptureTransform(DEFAULT_CAPTURE_TRANSFORM);
    setModelPresetRequest((prev) => ({ preset: 'isometric', id: prev.id + 1 }));
    setModelViewModeRequest((prev) => ({ mode: 'reality', id: prev.id + 1 }));
    setDemoResetNotice(true);
    window.setTimeout(() => setDemoResetNotice(false), 2200);
    if (presenterMode) {
      applyPresenterStep(0);
    }
  };

  const handleNavigate = (
    nextRoute: RouteId,
    focusComponentId?: ComponentId,
    viewMode?: WorkspaceViewMode,
  ) => {
    if (focusComponentId) setSelectedComponentId(focusComponentId);
    if (viewMode) {
      setModelViewModeRequest((prev) => ({ mode: viewMode, id: prev.id + 1 }));
    }
    setRoute(nextRoute);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleToggleDiscipline = (d: Discipline) => {
    setDisciplines((prev) => ({ ...prev, [d]: !prev[d] }));
  };

  const handleAddIssue = (input: {
    component: ProjectComponent;
    title: string;
    owner: string;
    nextAction: string;
  }) => {
    const { issue, activity } = createIssueRecord(issues, { ...input, role });
    setIssues((prev) => [issue, ...prev]);
    setActivities((prev) => [activity, ...prev]);
  };

  const handleUpdateIssueStatus = (issueId: string, status: IssueStatus) => {
    setIssues((prev) => prev.map((i) => (i.id === issueId ? { ...i, status } : i)));
    const target = issues.find((i) => i.id === issueId);
    if (target) {
      setActivities((prev) => [
        {
          id: `act-upd-${Date.now()}`,
          timestamp: 'Illustrative · Just now',
          title: `${issueId} marked ${status}`,
          detail: `${target.componentId}: ${target.title}`,
          relatedComponentId: target.componentId,
          role,
          simulated: true,
        },
        ...prev,
      ]);
    }
  };

  const handleLogFieldCheck = (component: ProjectComponent, note: string) => {
    const entry = createFieldCheckEntry(component, note, role, activities.length);
    setActivities((prev) => [entry, ...prev]);
  };

  const handleCreateClarification = (input: {
    component: ProjectComponent;
    topic: string;
    message: string;
    reason?: ClarificationReason;
    senderName?: string;
    sourceLabel?: string;
  }): CoordinationIssue => {
    const { issue, activity } = createClarificationIssue(issues, input);
    setIssues((prev) => [issue, ...prev]);
    setActivities((prev) => [activity, ...prev]);
    return issue;
  };

  const handleRespondToIssue = (
    issueId: string,
    input: {
      disposition: EngineerDisposition;
      response: string;
      status: IssueStatus;
    },
  ) => {
    const target = issues.find((i) => i.id === issueId);
    if (!target) return;
    const { issue: updated, activity } = applyEngineerResponse(target, input);
    setIssues((prev) => prev.map((i) => (i.id === issueId ? updated : i)));
    setActivities((prev) => [activity, ...prev]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#06070B] text-[#F5F7FA]">
      {/* Minimal Floating Spatial Top Bar — No Left Sidebar */}
      <header className="no-print sticky top-0 z-40 h-14 bg-[#06070B]/82 backdrop-blur-2xl border-b border-white/[0.06] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
        {/* Left: Official Logo + Project Switcher */}
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          <button
            type="button"
            aria-label="Open navigation menu"
            onClick={() => setMobileNavOpen(true)}
            className="lg:hidden p-1.5 -ml-1.5 text-[#8E98AB] hover:text-white rounded-full hover:bg-white/[0.08] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => handleNavigate('overview')}
            className="inline-flex items-center gap-2.5 text-[12px] font-semibold tracking-[0.14em] text-white whitespace-nowrap shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
          >
            <AeriaMark />
            <span>AERIA</span>
          </button>

          <span aria-hidden="true" className="hidden xl:inline h-3.5 w-px bg-white/[0.12]" />

          <button
            type="button"
            onClick={() => handleNavigate('projects')}
            title="Switch project"
            className={`hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              route === 'projects'
                ? 'bg-white/[0.1] text-white'
                : 'text-[#8E98AB] hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <span>Unit 204</span>
            <ChevronDown className="w-3 h-3 opacity-60" />
          </button>
        </div>

        {/* Center: WorldLabs-style Floating Horizontal Pill Navigation */}
        <nav
          aria-label="Workspace navigation"
          className="hidden lg:flex items-center gap-0.5 p-1 rounded-full bg-white/[0.035] border border-white/[0.08] shadow-[0_1px_0_rgba(255,255,255,0.04)_inset]"
        >
          {PRIMARY_NAV.map(({ id, shortLabel, label }) => {
            const active = route === id;
            return (
              <button
                key={id}
                type="button"
                title={label}
                aria-current={active ? 'page' : undefined}
                onClick={() => handleNavigate(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 text-[12px] font-medium rounded-full transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-[#06070B] shadow-sm'
                    : 'text-[#8E98AB] hover:text-[#F5F7FA] hover:bg-white/[0.05]'
                }`}
              >
                <span>{shortLabel}</span>
                {id === 'issues' && counts.openIssues > 0 && (
                  <span
                    className={`inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full font-mono text-[10px] font-semibold tabular-nums ${
                      active
                        ? 'bg-[#06070B] text-[#F87171]'
                        : 'bg-[#F87171]/18 text-[#F87171]'
                    }`}
                  >
                    {counts.openIssues}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Minimal Utility Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleNavigate('notes')}
            title="Demo Notes & pitch scripts"
            aria-label="Open Demo Notes"
            className={`hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-full transition-colors cursor-pointer ${
              route === 'notes'
                ? 'bg-white text-[#06070B]'
                : 'text-[#8E98AB] hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleResetDemo}
            aria-label="Reset demo dataset"
            title={demoResetNotice ? 'Demo reset complete' : 'Reset Cedar Heights demo dataset'}
            className={`hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-full transition-colors cursor-pointer ${
              demoResetNotice
                ? 'text-[#4ADE80] bg-[#4ADE80]/12'
                : 'text-[#8E98AB] hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <a
            href="/"
            title="Return to Aeria Showcase"
            className="hidden 2xl:inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#8E98AB] hover:text-white border border-white/[0.08] hover:border-white/[0.2] rounded-full transition-colors whitespace-nowrap shrink-0"
          >
            <span>Showcase</span>
            <ArrowUpRight className="w-3 h-3" />
          </a>

          <div
            role="group"
            aria-label="User role perspective"
            className="hidden md:flex items-center p-0.5 bg-white/[0.035] border border-white/[0.08] rounded-full shrink-0"
          >
            {(['Site Engineer', 'Design Engineer'] as UserRole[]).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setRole(option)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-full transition-colors whitespace-nowrap cursor-pointer ${
                  role === option
                    ? 'bg-white/[0.14] text-white'
                    : 'text-[#6B7587] hover:text-[#CBD5E1]'
                }`}
              >
                {option === 'Site Engineer' ? 'Site' : 'Design'}
              </button>
            ))}
          </div>

          {!presenterMode && (
            <button
              type="button"
              onClick={() => handleStartPresenter(0)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium text-white bg-[#2E5CFF] hover:bg-[#1E47E6] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3 h-3 fill-current" />
              <span className="hidden sm:inline">Present</span>
            </button>
          )}

          {!presenterMode && (
            <button
              type="button"
              aria-label="Open demo help and coordinate guide"
              onClick={() => setHelpOpen(true)}
              className="hidden sm:inline-flex items-center justify-center w-8 h-8 text-[#8E98AB] hover:text-white rounded-full hover:bg-white/[0.06] cursor-pointer shrink-0"
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </header>

      {/* Discreet guided Presenter Mode sequence bar */}
      {presenterMode && (
        <PresenterBar
          steps={PRESENTER_STEPS}
          activeIndex={presenterStepIndex}
          onSelectStep={applyPresenterStep}
          onBack={() =>
            applyPresenterStep(getPrevPresenterIndex(presenterStepIndex, PRESENTER_STEPS.length))
          }
          onNext={() =>
            applyPresenterStep(getNextPresenterIndex(presenterStepIndex, PRESENTER_STEPS.length))
          }
          onOpenNotes={() => handleNavigate('notes')}
          onExit={() => setPresenterMode(false)}
        />
      )}

      {/* Mobile navigation drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-[#06070B]/75 backdrop-blur-sm"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="w-[272px] max-w-[84vw] h-full bg-[#090B11] border-r border-white/[0.08] flex flex-col text-[#F5F7FA]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 h-14 flex items-center justify-between border-b border-white/[0.08]">
              <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.12em]">
                <AeriaMark />
                AERIA LABS
              </span>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 text-[#8E98AB] hover:text-white rounded-full cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav aria-label="Mobile workspace navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {MOBILE_NAV.map(({ id, label, icon: Icon }) => {
                const active = route === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleNavigate(id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-[13px] font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white text-[#06070B]'
                        : 'text-[#8E98AB] hover:bg-white/[0.05] hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                    {id === 'issues' && counts.openIssues > 0 && (
                      <span
                        className={`ml-auto px-1.5 py-0.5 rounded-full font-mono text-[10px] font-semibold tabular-nums ${
                          active
                            ? 'bg-[#06070B] text-[#F87171]'
                            : 'bg-[#F87171]/15 text-[#F87171]'
                        }`}
                      >
                        {counts.openIssues}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-white/[0.08] space-y-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleStartPresenter(0)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-[11px] font-medium bg-[#2E5CFF] text-white rounded-full cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-current" />
                  Present
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleResetDemo();
                    setMobileNavOpen(false);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-[11px] font-medium bg-white/[0.05] border border-white/[0.1] text-[#CBD5E1] rounded-full cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              </div>
              <div className="flex gap-1 p-0.5 bg-white/[0.04] rounded-full">
                {(['Site Engineer', 'Design Engineer'] as UserRole[]).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setRole(option)}
                    className={`flex-1 px-2 py-1.5 text-[11px] font-medium rounded-full cursor-pointer ${
                      role === option
                        ? 'bg-white text-[#06070B]'
                        : 'text-[#8E98AB]'
                    }`}
                  >
                    {option === 'Site Engineer' ? 'Site' : 'Design'}
                  </button>
                ))}
              </div>
              <a
                href="/"
                className="flex items-center justify-center gap-1 py-1 text-[11px] text-[#8E98AB] hover:text-white"
              >
                <span>Back to Showcase</span>
                <ArrowUpRight className="w-3 h-3" />
              </a>
            </div>
          </aside>
        </div>
      )}

      {/* Full-Width Spatial Canvas — No Sidebar Penalty */}
      <main
        className={`flex-1 min-w-0 w-full mx-auto px-4 sm:px-6 lg:px-8 ${
          route === 'model3d' || route === 'ar' || route === 'drawing'
            ? 'max-w-[1640px] py-4'
            : 'max-w-[1480px] py-5'
        }`}
      >
        {route === 'overview' && (
          <OverviewView
            components={components}
            activities={activities}
            counts={counts}
            role={role}
            selectedId={selectedComponentId}
            onSelectComponent={setSelectedComponentId}
            onNavigate={handleNavigate}
          />
        )}
        {route === 'projects' && <ProjectsView counts={counts} onNavigate={handleNavigate} />}
        {route === 'drawing' && (
          <DrawingView
            components={components}
            selectedId={selectedComponentId}
            disciplines={disciplines}
            role={role}
            onToggleDiscipline={handleToggleDiscipline}
            onSelectComponent={setSelectedComponentId}
            onNavigate={handleNavigate}
          />
        )}
        {route === 'model3d' && (
          <Model3DView
            components={components}
            selectedId={selectedComponentId}
            disciplines={disciplines}
            role={role}
            presetOverride={modelPresetRequest.preset}
            presetRequestId={modelPresetRequest.id}
            initialViewMode={modelViewModeRequest.mode}
            viewModeRequestId={modelViewModeRequest.id}
            captureTransform={captureTransform}
            onUpdateCaptureTransform={setCaptureTransform}
            onToggleDiscipline={handleToggleDiscipline}
            onSelectComponent={setSelectedComponentId}
            onNavigate={handleNavigate}
          />
        )}
        {route === 'verification' && (
          <VerificationView
            components={components}
            counts={counts}
            selectedId={selectedComponentId}
            role={role}
            onSelectComponent={setSelectedComponentId}
            onAddIssue={handleAddIssue}
            onNavigate={handleNavigate}
          />
        )}
        {route === 'ar' && (
          <ArPreviewView
            components={components}
            selectedId={selectedComponentId}
            disciplines={disciplines}
            role={role}
            onToggleDiscipline={handleToggleDiscipline}
            onSelectComponent={setSelectedComponentId}
            onCreateClarification={handleCreateClarification}
            onLogFieldCheck={handleLogFieldCheck}
            onSwitchRole={setRole}
            onNavigate={handleNavigate}
          />
        )}
        {route === 'issues' && (
          <IssuesView
            components={components}
            issues={issues}
            counts={counts}
            role={role}
            selectedComponentId={selectedComponentId}
            onSelectComponent={setSelectedComponentId}
            onSwitchRole={setRole}
            onCreateClarification={handleCreateClarification}
            onRespondToIssue={handleRespondToIssue}
            onUpdateIssueStatus={handleUpdateIssueStatus}
            onNavigate={handleNavigate}
          />
        )}
        {route === 'reports' && (
          <ReportsView
            components={components}
            issues={issues}
            counts={counts}
            role={role}
          />
        )}
        {route === 'notes' && (
          <DemoNotesView
            onStartPresenter={handleStartPresenter}
            onResetDemo={handleResetDemo}
          />
        )}

        {/* Quiet architectural footer */}
        <footer className="no-print mt-12 pt-5 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#6B7587]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-mono uppercase tracking-[0.08em] text-[#22D3EE]">
              Simulated demo data
            </span>
            <span aria-hidden="true" className="text-white/15">·</span>
            <span>
              {DEMO_PROJECT.name} ({DEMO_PROJECT.block} · {DEMO_PROJECT.unit}) — Embedded SVG drawing, sample GLB kitchen (not a live scan), illustrative MEP & simulated AR.
            </span>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="/"
              className="font-mono text-[#8E98AB] hover:text-white whitespace-nowrap transition-colors"
            >
              ← Showcase
            </a>
            <button
              type="button"
              onClick={() => handleNavigate('projects')}
              className="font-mono text-[#8E98AB] hover:text-white whitespace-nowrap cursor-pointer transition-colors"
            >
              Projects
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('notes')}
              className="font-mono text-[#A1AAB8] hover:text-white whitespace-nowrap cursor-pointer transition-colors"
            >
              Demo Notes
            </button>
          </div>
        </footer>
      </main>

      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
