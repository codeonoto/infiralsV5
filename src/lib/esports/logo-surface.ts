import surfaces from "./event-logo-surfaces.json" with { type: "json" };

// These source logos were checked against both light and dark surfaces.
export function eventLogoSurface(src?: string): string | undefined {
  return src && (surfaces as Record<string, string>)[src] === "light" ? "#f4f0e8" : undefined;
}
