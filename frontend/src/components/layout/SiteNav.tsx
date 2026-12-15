import { FileSearch, ArrowRight } from "lucide-react";
import type { AppRoute } from "../../hooks/useRoute";

interface SiteNavProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

export function SiteNav({ currentRoute, onNavigate }: SiteNavProps) {
  const navItems: { route: AppRoute; label: string }[] = [
    { route: "/", label: "Overview" },
    { route: "/app", label: "Analyzer" },
    { route: "/pricing", label: "Pricing" },
  ];

  return (
    <header className="site-nav">
      <button
        type="button"
        className="site-nav__brand"
        onClick={() => onNavigate("/")}
      >
        <span className="site-nav__logo">
          <FileSearch size={18} />
        </span>
        <span>Contract Lens</span>
      </button>

      <nav className="site-nav__links" aria-label="Primary navigation">
        {navItems.map((item) => (
          <button
            key={item.route}
            type="button"
            className={`site-nav__link ${currentRoute === item.route ? "is-active" : ""}`}
            onClick={() => onNavigate(item.route)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <button
        type="button"
        className="rl-button rl-button--primary site-nav__cta"
        onClick={() => onNavigate("/app")}
      >
        <span>Open Analyzer</span>
        <ArrowRight size={14} />
      </button>
    </header>
  );
}
