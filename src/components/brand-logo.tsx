import { logoPath, logoViewBox } from "./logo-data";
export function BrandLogo({ className = "", decorative = false }: { className?: string; decorative?: boolean }) {
  return <svg viewBox={logoViewBox} className={`brand-logo ${className}`} role={decorative ? undefined : "img"} aria-label={decorative ? undefined : "INFIRALS infinity and feather logo"} aria-hidden={decorative || undefined}><path className="logo-fill" fill="currentColor" fillRule="evenodd" d={logoPath} /><path className="logo-stroke" fill="none" stroke="currentColor" strokeWidth="0.8" d={logoPath} aria-hidden="true" /></svg>;
}
