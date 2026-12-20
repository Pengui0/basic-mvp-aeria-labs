export interface PresenterStep {
  id: string;
  number: number;
  title: string;
  cue: string;
  route: 'drawing' | 'model3d' | 'verification' | 'ar' | 'issues' | 'reports';
  focusComponentId: 'E-03' | 'P-02' | 'H-01';
  roleHint?: 'Site Engineer' | 'Design Engineer';
  cameraPreset?: 'isometric' | 'northEastWall';
  resetDisciplines?: boolean;
}

export const PRESENTER_STEPS: PresenterStep[] = [
  {
    id: 'step-drawing',
    number: 1,
    title: 'The drawing',
    cue: 'Start with the embedded sample plan MEP-K204 and toggle discipline layers to show there is no CAD upload or live DWG parse.',
    route: 'drawing',
    focusComponentId: 'E-03',
    resetDisciplines: true,
  },
  {
    id: 'step-site',
    number: 2,
    title: 'The site',
    cue: 'Show the procedural 3D kitchen cutaway sharing the exact SW floor-corner origin—no photogrammetry or live scan.',
    route: 'model3d',
    focusComponentId: 'E-03',
    cameraPreset: 'isometric',
    resetDisciplines: true,
  },
  {
    id: 'step-difference',
    number: 3,
    title: 'The difference',
    cue: 'Highlight E-03 to reveal the 180 mm illustrative east offset against the 50 mm demo tolerance, while H-01 remains unknown.',
    route: 'verification',
    focusComponentId: 'E-03',
  },
  {
    id: 'step-field',
    number: 4,
    title: 'The field',
    cue: 'Open the simulated AR preview (no live camera or tracking) showing approved design intent overlaid on the room with worker guidance.',
    route: 'ar',
    focusComponentId: 'E-03',
    resetDisciplines: true,
  },
  {
    id: 'step-handoff',
    number: 5,
    title: 'The handoff',
    cue: 'Submit a worker clarification as Site Engineer, then switch to Design Engineer to record a response locally.',
    route: 'issues',
    focusComponentId: 'E-03',
    roleHint: 'Site Engineer',
  },
  {
    id: 'step-report',
    number: 6,
    title: 'The report',
    cue: 'Close on AERIA-SV-204-001 showing the synced issue, engineer response, disclaimer, and local print/export actions.',
    route: 'reports',
    focusComponentId: 'E-03',
  },
];

export const PITCH_90_SEC = {
  title: '90-second pitch script',
  duration: '1:30',
  sections: [
    {
      time: '0:00 – 0:15',
      heading: 'The problem',
      text: 'On residential sites, MEP errors like a socket shifted 180 millimeters happen in the gap between approved drawings and field execution. Workers read flat sheets, engineers review photos later, and decisions get lost in chat threads.',
    },
    {
      time: '0:15 – 0:30',
      heading: 'Honest scope & concept',
      text: 'AERIA Site Intelligence is a hardcoded interactive concept prototype showing how one shared coordinate model connects both sides: design-to-site verification and worker-facing guidance. It uses an embedded sample SVG drawing, a procedural 3D kitchen cutaway, and a simulated AR preview—no live scan, CAD parse, camera tracking, or backend.',
    },
    {
      time: '0:30 – 1:10',
      heading: 'Live walk-through',
      text: 'Everything in Cedar Heights Unit 204 runs from one canonical dataset anchored to the south-west floor corner. On the drawing, E-03 sits at 3.35 m east. In the 3D cutaway and Site Verification table, the illustrative site observation is 180 mm east—exceeding our 50 mm demo tolerance—while exhaust sleeve H-01 stays honestly marked unknown instead of fabricating a marker. In our simulated Field AR view, a worker sees that exact hold instruction, sends a clarification, and the Design Engineer answers locally.',
    },
    {
      time: '1:10 – 1:30',
      heading: 'Closing',
      text: 'That handoff updates the live report AERIA-SV-204-001 immediately, ready to copy, export as JSON, or print. All numbers here are illustrative demo data, designed to prove the end-to-end coordination workflow before production capture pipelines are wired in.',
    },
  ],
};

export const SCRIPT_3_MIN = {
  title: '3-minute click-through script',
  duration: '3:00',
  sections: [
    {
      time: '0:00 – 0:25',
      step: 'Start in Presenter Mode',
      text: 'Open Presenter Mode from the top bar. Mention upfront: "This is a local, hardcoded interactive prototype running offline in the browser with simulated demo data—no external APIs, no login, and no file upload." Point out the Cedar Heights Residences / Unit 204 Kitchen breadcrumb and persistent "Simulated demo data" badge.',
    },
    {
      time: '0:25 – 0:50',
      step: 'Step 1 · The drawing',
      text: 'Show embedded sheet MEP-K204 Rev B ("Sample drawing · Embedded demo asset"). Toggle the Electrical and Plumbing checkboxes off and back on to prove the plan layers are interactive. Click E-03 and point out the red +180 mm indicator and cyan design-intent marker. Briefly note H-01 shows planned position only because its observed position is unknown.',
    },
    {
      time: '0:50 – 1:15',
      step: 'Step 2 · The site',
      text: 'Click Next to open the 3D Site Model in Isometric view. Explain that this is a pre-authored procedural 3D cutaway—not live photogrammetry or Gaussian Splatting—aligned to the exact same SW floor-corner origin (X east, Y up, Z north). Orbit once and toggle Design intent or Walls to show real local interactivity.',
    },
    {
      time: '1:15 – 1:45',
      step: 'Step 3 · The difference',
      text: 'Click Next to open Site Verification with E-03 selected. Point out the 180 mm illustrative east offset versus the 50 mm demo tolerance, P-02 within demo tolerance (~22 mm), and H-01 marked Requires inspection with no fabricated coordinate. Optionally tap Replay on the clearly labeled simulated comparison sequence.',
    },
    {
      time: '1:45 – 2:15',
      step: 'Step 4 · The field',
      text: 'Click Next to open Field AR ("AR PREVIEW · SIMULATED"). State clearly that this is a simulated preview over the procedural 3D model with no device camera, ARKit, or ARCore tracking. Switch between Guidance and Verification modes, toggle the Planned model overlay, and read the E-03 worker hold message aloud.',
    },
    {
      time: '2:15 – 2:45',
      step: 'Step 5 · The handoff',
      text: 'Click Next to open Issues in Site Engineer view. Submit a short clarification note for E-03 (for example, "Confirm backsplash margin before moving socket") and point out the sidebar open-issue count increment. Switch the role toggle to Design Engineer—noting this is a local UI switch, not auth—select the new issue, choose "Site recheck requested" or "Clarification provided", type a response, and save.',
    },
    {
      time: '2:45 – 3:00',
      step: 'Step 6 · The report',
      text: 'Click Next to open Reports (AERIA-SV-204-001, labeled "Demo report"). Show the disclaimer banner, updated summary counts, vector plan extract, and the exact clarification and engineer response synced live. Click Copy summary to show instant clipboard feedback, and mention Reset demo restores the starting state in one click for the next judge.',
    },
  ],
};

export const PRESENTER_DISCLOSURES = [
  'Hardcoded interactive concept prototype running locally in the browser with zero external API calls, logins, file uploads, or camera permission prompts.',
  'Sample drawing MEP-K204 is an embedded static SVG asset—not a live CAD/DWG parser.',
  '3D kitchen model is a pre-authored procedural Three.js cutaway—not photogrammetry, COLMAP, Gaussian Splatting, or ToF reconstruction.',
  'Field AR is a simulated preview overlaid on the hardcoded 3D room—not live device-camera AR, ARKit, or ARCore tracking.',
  'All coordinates, 50 mm demo tolerances, and findings are illustrative demo data—not certified inspections, surveys, or engineering approvals.',
];
