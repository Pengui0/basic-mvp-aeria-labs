interface AeriaLogoProps {
  className?: string;
  variant?: 'dark' | 'light';
}

/**
 * Official AERIA Labs monogram (processed from user-supplied logo asset).
 * variant="dark"  -> crisp white/silver mark for dark obsidian surfaces.
 * variant="light" -> crisp dark-ink mark for white / print report surfaces.
 */
export function AeriaLogo({ className = 'w-5 h-5', variant = 'dark' }: AeriaLogoProps) {
  const src =
    variant === 'light'
      ? '/brand/aeria-logo-mark-light.png'
      : '/brand/aeria-logo-mark.png';

  return (
    <img
      src={src}
      alt="AERIA Labs"
      className={`object-contain shrink-0 select-none ${className}`}
      draggable={false}
    />
  );
}
