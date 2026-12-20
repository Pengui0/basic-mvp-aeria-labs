# AERIA Site Intelligence — Demo Notes & Presentation Scripts

> **Honest framing:** AERIA Site Intelligence is a **hardcoded interactive concept prototype** running locally in the browser. It uses an **embedded static SVG drawing**, a **pre-authored procedural 3D kitchen cutaway**, and a **simulated AR preview** with illustrative demo data. There are no external API calls, no login, no CAD/DWG file uploads, no live camera permissions or tracking, and no backend dependency once loaded.

---

## Pre-flight Checklist
- Load the app directly into **Cedar Heights Residences / Block B / Unit 204 / Kitchen**.
- Click **Presenter Mode** in the top bar (or press **Reset demo** between runs to restore the initial dataset cleanly).
- Optional: keep the browser window at `1440×900` or `1280×800` for comfortable side-by-side drawing, 3D, and report layouts.
- Normal sidebar navigation remains accessible at all times; click **Exit presenter** whenever you want to explore freely.

## Canonical Demo Numbers (Single Dataset)
- **Room:** `4.20 m × 3.60 m × 2.80 m` · Origin: SW interior floor corner `(0, 0, 0)` · `X` east, `Y` up, `Z` north
- **E-03 (Electrical socket):** Planned `(3.35, 1.15, 3.60) m` · Observed `(3.53, 1.15, 3.60) m` · **180 mm east** · 50 mm demo tolerance · `Deviation`
- **P-02 (Water inlet):** Planned `(1.20, 0.55, 3.60) m` · Observed `(1.22, 0.56, 3.60) m` · **≈ 22 mm offset** · 50 mm demo tolerance · `Within demo tolerance`
- **H-01 (Exhaust sleeve):** Planned `(4.20, 2.30, 2.15) m` · Observed **Unknown** · `Requires inspection` (no fabricated marker shown)
- **Report ID:** `AERIA-SV-204-001` (`Demo report`)

---

## 90-Second Pitch Script

**[0:00 – 0:15] The problem**
On residential sites, MEP errors like a socket shifted 180 millimeters happen in the gap between approved drawings and field execution. Workers read flat sheets, engineers review photos later, and decisions get lost in chat threads.

**[0:15 – 0:30] Honest scope & concept**
AERIA Site Intelligence is a hardcoded interactive concept prototype showing how one shared coordinate model connects both sides: design-to-site verification and worker-facing guidance. It uses an embedded sample SVG drawing, a procedural 3D kitchen cutaway, and a simulated AR preview—no live scan, CAD parse, camera tracking, or backend.

**[0:30 – 1:10] Live walk-through**
Everything in Cedar Heights Unit 204 runs from one canonical dataset anchored to the south-west floor corner. On the drawing, E-03 sits at 3.35 m east. In the 3D cutaway and Site Verification table, the illustrative site observation is 180 mm east—exceeding our 50 mm demo tolerance—while exhaust sleeve H-01 stays honestly marked unknown instead of fabricating a marker. In our simulated Field AR view, a worker sees that exact hold instruction, sends a clarification, and the Design Engineer answers locally.

**[1:10 – 1:30] Closing**
That handoff updates the live report `AERIA-SV-204-001` immediately, ready to copy, export as JSON, or print. All numbers here are illustrative demo data, designed to prove the end-to-end coordination workflow before production capture pipelines are wired in.

---

## 3-Minute Click-Through Script

1. **[0:00 – 0:25] Start in Presenter Mode**
   Open **Presenter Mode** from the top bar. Mention upfront: *"This is a local, hardcoded interactive prototype running offline in the browser with simulated demo data—no external APIs, no login, and no file upload."* Point out the Cedar Heights Residences / Unit 204 Kitchen breadcrumb and persistent **Simulated demo data** badge.

2. **[0:25 – 0:50] Step 1 · The drawing**
   Show embedded sheet `MEP-K204 Rev B` (`Sample drawing · Embedded demo asset`). Toggle the **Electrical** and **Plumbing** checkboxes off and back on to prove the plan layers are interactive. Click **E-03** and point out the red `+180 mm` indicator and cyan design-intent marker. Briefly note **H-01** shows planned position only because its observed position is unknown.

3. **[0:50 – 1:15] Step 2 · The site**
   Click **Next** to open the **3D Site Model** in Isometric view. Explain that this is a pre-authored procedural 3D cutaway—not live photogrammetry or Gaussian Splatting—aligned to the exact same SW floor-corner origin (`X` east, `Y` up, `Z` north). Orbit once and toggle **Design intent** or **Walls** to show real local interactivity.

4. **[1:15 – 1:45] Step 3 · The difference**
   Click **Next** to open **Site Verification** with **E-03** selected. Point out the **180 mm illustrative east offset** versus the 50 mm demo tolerance, **P-02** within demo tolerance (`≈ 22 mm`), and **H-01** marked `Requires inspection` with no fabricated coordinate. Optionally tap **Replay** on the clearly labeled simulated comparison sequence.

5. **[1:45 – 2:15] Step 4 · The field**
   Click **Next** to open **Field AR** (`AR PREVIEW · SIMULATED`). State clearly that this is a simulated preview over the procedural 3D model with no device camera, ARKit, or ARCore tracking. Switch between **Guidance** and **Verification** modes, toggle the **Planned model overlay**, and read the E-03 worker hold message aloud.

6. **[2:15 – 2:45] Step 5 · The handoff**
   Click **Next** to open **Issues** in **Site Engineer** view. Submit a short clarification note for **E-03** (e.g., *"Confirm backsplash margin before moving socket"*) and point out the sidebar open-issue count increment. Switch the role toggle to **Design Engineer**—noting this is a local UI switch, not auth—select the new issue, choose a disposition, enter a response, and save.

7. **[2:45 – 3:00] Step 6 · The report**
   Click **Next** to open **Reports** (`AERIA-SV-204-001`, labeled `Demo report`). Show the disclaimer banner, updated summary counts, vector plan extract, and the exact clarification and engineer response synced live. Click **Copy summary** to show clipboard feedback, and mention **Reset demo** restores the starting state in one click for the next judge.

---

## Honest Disclosures for Judges Q&A
- **No external API calls:** Core workflow runs locally in memory with zero backend dependencies.
- **No login / auth:** Role switching between `Site Engineer` and `Design Engineer` is a local UI perspective toggle.
- **No file upload / CAD parse:** Drawing `MEP-K204` is a bundled static SVG asset.
- **No live AR or 3D capture:** Both the procedural 3D kitchen cutaway and simulated AR preview are pre-authored concept assets.
- **Illustrative data only:** Coordinates, 50 mm demo thresholds, and report outputs are not certified inspections, surveys, or engineering approvals.
- **Reset behavior:** State is intentionally held in memory so clicking **Reset demo** or refreshing restores the clean seeded dataset instantly.
