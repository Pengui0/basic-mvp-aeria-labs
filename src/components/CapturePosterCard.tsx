import { ArrowUpRight } from 'lucide-react';

interface CapturePosterCardProps {
  onOpenReality: () => void;
  compact?: boolean;
  imageSrc?: string;
}

/**
 * High-craft photorealistic preview card for Overview / Projects.
 * Uses the copied showcase room render (/images/rooms/kitchen.webp) with no
 * duplicate WebGL context and no 404 probe when no custom poster is supplied.
 */
export function CapturePosterCard({
  onOpenReality,
  imageSrc = '/images/rooms/kitchen.webp',
}: CapturePosterCardProps) {
  return (
    <button
      type="button"
      onClick={onOpenReality}
      aria-label="Open full interactive 3D Interior"
      className="group relative w-full h-full flex items-center justify-center overflow-hidden bg-[#090B11] text-left cursor-pointer"
    >
      <img
        src={imageSrc}
        alt="Cedar Heights Unit 204 Kitchen — sample 3D environment preview"
        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
      />
      {/* Subtle cinematic vignette */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06070B]/85 via-transparent to-[#06070B]/40" />

      <div className="pointer-events-none absolute top-4 left-4 flex flex-wrap items-center gap-1.5">
        <span className="px-2.5 py-1 text-[10px] font-mono font-semibold tracking-[0.08em] uppercase rounded-full bg-[#06070B]/80 border border-white/[0.14] text-[#F5F7FA] backdrop-blur-md">
          Sample 3D Preview · GLB Ready
        </span>
      </div>

      <div className="pointer-events-none absolute top-4 right-4 inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium rounded-full bg-white text-[#06070B] shadow-lg group-hover:bg-[#2E5CFF] group-hover:text-white transition-colors duration-200">
        <span>Open 3D Interior</span>
        <ArrowUpRight className="w-3.5 h-3.5" />
      </div>
    </button>
  );
}
