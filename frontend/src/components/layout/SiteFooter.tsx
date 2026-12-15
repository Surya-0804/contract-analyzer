import type { AppRoute } from "../../hooks/useRoute";

interface SiteFooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function SiteFooter({ onNavigate }: SiteFooterProps) {
  return (
    <footer className="site-footer">
      <div className="site-footer__brand">
        <strong>Contract Lens</strong>
        <p>Automated contract clause risk analysis — informational only, not legal advice.</p>
      </div>
      <div className="site-footer__links">
        <button type="button" onClick={() => onNavigate("/app")}>
          Analyzer
        </button>
        <button type="button" onClick={() => onNavigate("/pricing")}>
          Pricing
        </button>
        <button type="button" onClick={() => onNavigate("/privacy")}>
          Privacy
        </button>
        <button type="button" onClick={() => onNavigate("/terms")}>
          Terms
        </button>
      </div>
    </footer>
  );
}
