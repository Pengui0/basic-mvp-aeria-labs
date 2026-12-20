import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_COMPONENTS, INITIAL_ISSUES } from '../data/demoProject';
import { PITCH_90_SEC, PRESENTER_STEPS, SCRIPT_3_MIN } from '../data/demoScripts';
import {
  CAPTURE_ASSETS,
  buildSpatialEntities,
  computeLandmarkAlignment,
  getUpAxisRotationXRad,
  isValidAssetResponse,
} from '../data/spatialModel';
import {
  applyEngineerResponse,
  buildCompactIssueSummary,
  buildReportText,
  clampPresenterStepIndex,
  computeDistanceMm,
  computeSummaryCounts,
  createClarificationIssue,
  createIssueRecord,
  createResetDemoFilters,
  cycleIssueStatus,
  filterComponents,
  formatCoordTuple,
  getNextPresenterIndex,
  getPrevPresenterIndex,
  getReadableElevation,
  getWorkerArGuidance,
  roomToWorldCoords,
} from './siteLogic';

test('canonical component geometry matches exact spec distances', () => {
  const e03 = INITIAL_COMPONENTS.find((c) => c.id === 'E-03')!;
  const p02 = INITIAL_COMPONENTS.find((c) => c.id === 'P-02')!;
  const h01 = INITIAL_COMPONENTS.find((c) => c.id === 'H-01')!;

  assert.equal(computeDistanceMm(e03.plannedPosition, e03.observedPosition!), 180);
  assert.equal(computeDistanceMm(p02.plannedPosition, p02.observedPosition!), 22);
  assert.equal(h01.observedPosition, null);
  assert.equal(h01.status, 'requires_inspection');
  assert.equal(e03.demoToleranceMm, 50);
  assert.equal(p02.demoToleranceMm, 50);
});

test('roomToWorldCoords maps SW corner origin to centered Three.js space', () => {
  assert.deepEqual(roomToWorldCoords({ x: 0, y: 0, z: 0 }), [-2.1, 0, 1.8]);
  assert.deepEqual(roomToWorldCoords({ x: 4.2, y: 2.8, z: 3.6 }), [2.1, 2.8, -1.8]);
  // E-03 planned (3.35, 1.15, 3.60)
  const [ex, ey, ez] = roomToWorldCoords({ x: 3.35, y: 1.15, z: 3.6 });
  assert.equal(Number(ex.toFixed(2)), 1.25);
  assert.equal(ey, 1.15);
  assert.equal(Number(ez.toFixed(2)), -1.8);
});

test('computeSummaryCounts and discipline filtering are exact', () => {
  const counts = computeSummaryCounts(INITIAL_COMPONENTS, INITIAL_ISSUES);
  assert.equal(counts.totalComponents, 3);
  assert.equal(counts.deviations, 1);
  assert.equal(counts.withinDemoTolerance, 1);
  assert.equal(counts.requiresInspection, 1);
  assert.equal(counts.openIssues, 1);
  assert.equal(counts.inReviewIssues, 1);

  const onlyHvac = filterComponents(INITIAL_COMPONENTS, 'all', {
    Electrical: false,
    Plumbing: false,
    HVAC: true,
  });
  assert.equal(onlyHvac.length, 1);
  assert.equal(onlyHvac[0].id, 'H-01');
});

test('issue lifecycle and report generation reflect status updates', () => {
  assert.equal(cycleIssueStatus('Open'), 'In review');
  assert.equal(cycleIssueStatus('In review'), 'Resolved');
  assert.equal(cycleIssueStatus('Resolved'), 'Open');

  const e03 = INITIAL_COMPONENTS[0];
  const { issue, activity } = createIssueRecord(INITIAL_ISSUES, {
    component: e03,
    title: 'Confirm tile margin clearance',
    owner: 'Resident Architect',
    nextAction: 'Issue updated elevation sheet.',
    role: 'Design Engineer',
  });
  assert.equal(issue.id, 'ISS-204-03');
  assert.equal(activity.relatedComponentId, 'E-03');

  const updatedIssues = INITIAL_ISSUES.map((i) =>
    i.id === 'ISS-204-01' ? { ...i, status: 'Resolved' as const } : i,
  );
  const report = buildReportText(
    'Cedar Heights Residences',
    'Design Engineer',
    INITIAL_COMPONENTS,
    updatedIssues,
  );
  assert.match(report, /\[Resolved\]/);
  assert.match(report, /Unknown \(unobserved\)/);
  assert.equal(formatCoordTuple(null), 'Unknown (unobserved)');
});

test('Field AR worker guidance copy and clarification issue creation are exact', () => {
  assert.equal(
    getWorkerArGuidance('E-03'),
    'The approved demo drawing places socket E-03 at the marked position. The illustrative site observation is 180 mm east of the planned point. Do not relocate the installation without confirmation from the responsible engineer.',
  );
  assert.equal(
    getWorkerArGuidance('P-02'),
    'The illustrative observed point is approximately 22 mm from the planned location and is within the configured demo threshold. This is not a code approval.',
  );
  assert.equal(
    getWorkerArGuidance('H-01'),
    'The exhaust sleeve is not sufficiently visible in the sample capture. Obtain a clearer view or ask the responsible engineer to verify it.',
  );
  assert.equal(
    getReadableElevation({ x: 3.35, y: 1.15, z: 3.6 }),
    '1.15 m above FFL · 3.35 m east · 3.60 m north',
  );

  const h01 = INITIAL_COMPONENTS.find((c) => c.id === 'H-01')!;
  const { issue, activity } = createClarificationIssue(INITIAL_ISSUES, {
    component: h01,
    topic: 'Confirm sleeve height before framing',
    reason: 'Cannot verify on site',
    message: 'Need clearer reference from ceiling slab before marking East wall.',
    sourceLabel: 'Field AR (simulated)',
  });
  assert.equal(issue.id, 'ISS-204-03');
  assert.equal(issue.owner, 'Design Engineer');
  assert.equal(issue.status, 'Open');
  assert.equal(issue.componentId, 'H-01');
  assert.equal(issue.reason, 'Cannot verify on site');
  assert.match(issue.summary, /Field AR/);
  assert.equal(activity.relatedComponentId, 'H-01');
  assert.equal(activity.role, 'Site Engineer');
});

test('preloaded E-03 issue, Design Engineer response, and report summary match spec', () => {
  const e03Issue = INITIAL_ISSUES.find((i) => i.id === 'ISS-204-01')!;
  assert.equal(e03Issue.title, 'E-03 socket position differs from approved demo layout');
  assert.equal(e03Issue.severity, 'High');
  assert.equal(e03Issue.status, 'Open');
  assert.equal(e03Issue.summary, 'Illustrative observed point is 180 mm east of the planned position.');
  assert.equal(e03Issue.nextAction, 'Responsible engineer review before any installation change.');

  const { issue: responded, activity } = applyEngineerResponse(e03Issue, {
    disposition: 'Escalated for design review',
    response: 'Hold backsplash install pending updated MEP-K204 sheet.',
    status: 'In review',
  });
  assert.equal(responded.engineerDisposition, 'Escalated for design review');
  assert.equal(responded.status, 'In review');
  assert.equal(activity.role, 'Design Engineer');

  const summary = buildCompactIssueSummary('Cedar Heights Residences', INITIAL_COMPONENTS, [responded]);
  assert.match(summary, /AERIA-SV-204-001/);
  assert.match(summary, /Demo report/);
  assert.match(summary, /Escalated for design review/);
  assert.match(summary, /Not a certified inspection, survey or engineering approval\./);
});

test('presenter mode sequence, clamping, reset filters, and honest scripts match spec', () => {
  assert.deepEqual(
    PRESENTER_STEPS.map((s) => s.title),
    ['The drawing', 'The site', 'The difference', 'The field', 'The handoff', 'The report'],
  );
  assert.equal(clampPresenterStepIndex(-2, PRESENTER_STEPS.length), 0);
  assert.equal(clampPresenterStepIndex(99, PRESENTER_STEPS.length), 5);
  assert.equal(getPrevPresenterIndex(0, PRESENTER_STEPS.length), 0);
  assert.equal(getNextPresenterIndex(0, PRESENTER_STEPS.length), 1);
  assert.equal(getNextPresenterIndex(5, PRESENTER_STEPS.length), 5);
  assert.equal(getPrevPresenterIndex(5, PRESENTER_STEPS.length), 4);
  assert.deepEqual(createResetDemoFilters(), { Electrical: true, Plumbing: true, HVAC: true });

  const pitchText = PITCH_90_SEC.sections.map((s) => s.text).join(' ');
  const scriptText = SCRIPT_3_MIN.sections.map((s) => s.text).join(' ');
  assert.match(pitchText, /hardcoded interactive concept prototype/i);
  assert.match(pitchText, /procedural 3D/i);
  assert.match(pitchText, /simulated AR preview/i);
  assert.match(scriptText, /hardcoded interactive prototype/i);
  assert.match(scriptText, /procedural 3D/i);
  assert.match(scriptText, /simulated/i);
});

test('spatial model entities preserve canonical coordinates and honest provenance', () => {
  assert.equal(CAPTURE_ASSETS.realitySplatUrl, '/assets/aeria/reality/room-scan.ply');
  assert.equal(CAPTURE_ASSETS.geometryMeshUrl, '/assets/aeria/geometry/room-mesh.glb');
  assert.equal(CAPTURE_ASSETS.posterImageUrl, '/assets/aeria/reference/room-poster.webp');

  const entities = buildSpatialEntities(INITIAL_COMPONENTS);
  assert.equal(entities.length, 3);

  const e03 = entities.find((e) => e.componentId === 'E-03')!;
  const p02 = entities.find((e) => e.componentId === 'P-02')!;
  const h01 = entities.find((e) => e.componentId === 'H-01')!;

  assert.deepEqual(e03.plannedPosition, { x: 3.35, y: 1.15, z: 3.6 });
  assert.deepEqual(e03.observedPosition, { x: 3.53, y: 1.15, z: 3.6 });
  assert.equal(p02.verificationStatus, 'within_demo_tolerance');
  assert.equal(h01.observedPosition, null);
  assert.equal(h01.verificationStatus, 'requires_inspection');
  assert.equal(e03.evidenceProvenance.automatedSegmentation, false);
  assert.equal(e03.evidenceProvenance.scanMeasured, false);
  assert.ok(e03.relationships.length >= 2);
});

test('corner-landmark alignment and asset probe validation behave accurately', () => {
  assert.equal(getUpAxisRotationXRad('Y-up'), 0);
  assert.equal(Number(getUpAxisRotationXRad('Z-up').toFixed(4)), Number((-Math.PI / 2).toFixed(4)));

  // Requires at least 2 enabled landmarks
  const single = computeLandmarkAlignment(
    [
      {
        id: 'sw',
        label: 'SW',
        canonicalCorner: { x: 0, y: 0, z: 0 },
        capturePoint: { x: 0, y: 0, z: 0 },
        enabled: true,
      },
    ],
    'Y-up',
  );
  assert.equal(single.ok, false);

  // Known 2x smaller scan shifted by +1m east should recover scale ~2.0 and translation
  const aligned = computeLandmarkAlignment(
    [
      {
        id: 'sw',
        label: 'SW',
        canonicalCorner: { x: 0, y: 0, z: 0 },
        capturePoint: { x: 0.5, y: 0, z: 0 },
        enabled: true,
      },
      {
        id: 'se',
        label: 'SE',
        canonicalCorner: { x: 4.2, y: 0, z: 0 },
        capturePoint: { x: 2.6, y: 0, z: 0 },
        enabled: true,
      },
    ],
    'Y-up',
  );
  assert.equal(aligned.ok, true);
  if (aligned.ok) {
    assert.equal(aligned.transform.calibrationStatus, 'landmark_aligned');
    assert.equal(aligned.transform.scale, 2);
    assert.equal(aligned.transform.rotationDeg.y, 0);
    assert.equal(aligned.transform.translation.x, -1);
  }

  // Reject Vite SPA HTML fallback responses for missing binary assets
  assert.equal(isValidAssetResponse(true, 'text/html; charset=utf-8'), false);
  assert.equal(isValidAssetResponse(false, 'application/octet-stream'), false);
  assert.equal(isValidAssetResponse(true, 'model/gltf-binary'), true);
  assert.equal(isValidAssetResponse(true, 'image/webp'), true);
  assert.equal(isValidAssetResponse(true, 'application/octet-stream'), true);
});
