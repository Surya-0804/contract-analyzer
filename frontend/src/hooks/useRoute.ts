import { useCallback, useEffect, useState } from "react";
import { normalizeRoute, type AppRoute } from "../utils/routes";

export type { AppRoute };

export function useRoute() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window === "undefined" ? "/" : normalizeRoute(window.location.pathname),
  );

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizeRoute(window.location.pathname));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute) => {
    if (typeof window !== "undefined" && window.location.pathname !== nextRoute) {
      window.history.pushState({}, "", nextRoute);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    setRoute(nextRoute);
  }, []);

  return { route, navigate };
}
