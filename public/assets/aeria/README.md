# AERIA Local 3D Asset Directory

## Active Primary Asset
- `public/assets/aeria/geometry/room-mesh.glb` — **Installed** (source: `modular-kitchen-interior.glb`, 1.53 MB, 19,196 triangles, 1 PBR material with embedded diffuse/ORM/normal JPEG maps). Used as the **sample 3D kitchen environment** in **3D Interior**, **Geometry**, **Engineering**, and **Field AR** views. *Not an actual reconstructed site.*

## Optional Future Assets
- `public/assets/aeria/reality/room-scan.ply` — Optional 3D Gaussian Splat. Spark (`@sparkjsdev/spark`) stays code-split and is **not** downloaded or loaded unless this file is supplied.
- `public/assets/aeria/reference/room-poster.webp` — Optional lightweight raster preview poster for the Overview page (falls back cleanly to the vector plan extract if absent).

## Alignment & Data Provenance
- Canonical demo coordinates (`E-03`, `P-02`, `H-01`), tolerances (`50 mm` demo tolerance), and discrepancy statuses are **illustrative hardcoded demo data**, not measured from the imported GLB.
- Use **3D Site Model → Align** to adjust Translation, Rotation (including `±90°`/`180°` Y quick buttons), Scale, Up-Axis (`Y-up` / `Z-up`), and corner-landmark alignment.
