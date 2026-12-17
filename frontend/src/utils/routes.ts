export type AppRoute = "/" | "/app" | "/pricing" | "/privacy" | "/terms";

const VALID_ROUTES = new Set<string>(["/", "/app", "/pricing", "/privacy", "/terms"]);

export function normalizeRoute(pathname: string): AppRoute {
  const cleaned = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return VALID_ROUTES.has(cleaned) ? (cleaned as AppRoute) : "/";
}
