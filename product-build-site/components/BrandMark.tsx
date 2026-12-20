import Image from "next/image";

interface BrandMarkProps {
  className?: string;
  tone?: "auto" | "light" | "dark";
}

/**
 * Official Aeria Labs geometric monogram (exact uploaded logo asset).
 * tone="light" forces crisp white mark (for dark backgrounds like Preloader).
 * tone="dark" forces crisp obsidian mark (for light backgrounds).
 * tone="auto" adapts automatically to Navbar/theme inversion state.
 */
export function BrandMark({ className = "h-5 w-5", tone = "auto" }: BrandMarkProps) {
  const toneClass =
    tone === "light"
      ? "invert-0"
      : tone === "dark"
        ? "invert"
        : "invert group-data-[over-dark=true]:invert-0 [[data-theme=inverted]_&]:invert-0 [[data-theme=inverted]_&]:group-data-[over-dark=true]:invert";

  return (
    <span className={`relative inline-block shrink-0 ${className}`}>
      <Image
        src="/brand/aeria-logo-mark.png"
        alt="Aeria Labs"
        fill
        sizes="64px"
        unoptimized
        className={`object-contain ${toneClass}`}
      />
    </span>
  );
}

export default BrandMark;
