import { logoPath, logoViewBox } from "./logo-data";

export function BrandLogo({ className = "", decorative = false, inline = false }: { className?: string; decorative?: boolean; inline?: boolean }) {
  if (inline) {
    return (
      <svg viewBox={logoViewBox} className={`brand-logo ${className}`.trim()} role={decorative ? undefined : "img"} aria-label={decorative ? undefined : "INFIRALS infinity and feather logo"} aria-hidden={decorative || undefined}>
        <path className="logo-fill" fill="currentColor" fillRule="evenodd" d={logoPath} />
        <path className="logo-stroke" fill="none" stroke="currentColor" strokeWidth="0.8" d={logoPath} aria-hidden="true" />
      </svg>
    );
  }
  return (
    <svg
      viewBox={logoViewBox}
      className={`brand-logo brand-logo-mask ${className}`.trim()}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : "INFIRALS infinity and feather logo"}
      aria-hidden={decorative || undefined}
    />
  );
}
