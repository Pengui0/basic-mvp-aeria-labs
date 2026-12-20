import { X } from 'lucide-react';
import { DEMO_PROJECT } from '../data/demoProject';
import { AeriaLogo } from './AeriaLogo';

interface HelpDialogProps {
  open: boolean;
  onClose: () => void;
}

export function HelpDialog({ open, onClose }: HelpDialogProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#0D1018] border border-white/[0.12] p-6 shadow-2xl space-y-5 text-[#F5F7FA]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <AeriaLogo className="w-8 h-8" />
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#22D3EE]">
                Demo Environment
              </p>
              <h2 id="help-dialog-title" className="mt-0.5 text-lg font-semibold tracking-[-0.02em]">
                AERIA Site Intelligence
              </h2>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close help dialog"
            onClick={onClose}
            className="p-1.5 text-[#8E98AB] hover:text-white rounded-full hover:bg-white/[0.08] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm leading-relaxed text-[#A1AAB8]">
          This interactive concept demo connects design-to-site verification, sample 3D GLB kitchen
          visualization, illustrative MEP coordination, and worker-facing field guidance. All
          findings are illustrative hardcoded demo data — not measured site results, live scans, or
          code tolerances.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-white/[0.08] pt-4 text-xs">
          <div>
            <div className="font-semibold text-[#F5F7FA]">Coordinate System</div>
            <p className="mt-1.5 text-[#8E98AB] font-mono leading-relaxed text-[11px]">
              Origin: SW floor corner (0, 0, 0)
              <br />
              X east · Y up · Z north
              <br />
              {DEMO_PROJECT.room.widthM.toFixed(2)} × {DEMO_PROJECT.room.depthM.toFixed(2)} ×{' '}
              {DEMO_PROJECT.room.heightM.toFixed(2)} m
            </p>
          </div>

          <div>
            <div className="font-semibold text-[#F5F7FA]">Semantic Color Key</div>
            <ul className="mt-1.5 space-y-1.5 text-[#A1AAB8]">
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#22D3EE]" />
                Cyan: Design-intent geometry
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#FBBF24]" />
                Amber: Requires inspection
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#F87171]" />
                Red: Flagged demo deviation
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#4ADE80]" />
                Green: Within demo tolerance
              </li>
            </ul>
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-white/[0.08]">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-medium text-white bg-[#2E5CFF] rounded-full hover:bg-[#1E47E6] cursor-pointer transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
