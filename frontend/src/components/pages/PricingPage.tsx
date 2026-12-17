import { Check } from "lucide-react";

interface PricingPageProps {
  onStartAnalyze: () => void;
}

const PLANS = [
  {
    name: "Open Beta",
    price: "$0",
    cadence: "during beta",
    badge: "Active now",
    description: "Try Contract Lens immediately with no account required while accounts and billing are in rollout.",
    features: [
      "Full clause segmentation & 1–5 risk scoring",
      "Cross-clause contradiction detection",
      "Word-level AI redline rewrites & .md export",
      "Grounded contract Q&A chat (rate-limited)",
    ],
    cta: "Start Analyzing Free",
    highlighted: true,
  },
  {
    name: "Starter Credit Pack",
    price: "$9",
    cadence: "15 contract credits (planned)",
    badge: "Coming in Phase 3",
    description: "Pay-as-you-go credits for freelancers, founders, and job seekers reviewing agreements occasionally.",
    features: [
      "Saved contract analysis history",
      "Persistent chat threads per contract",
      "Credits never expire & auto-refund on failures",
      "Priority rate limits",
    ],
    cta: "Try Beta Free",
    highlighted: false,
  },
  {
    name: "Pro Workspace",
    price: "$29",
    cadence: "per month (planned)",
    badge: "Coming in Phase 3",
    description: "For teams and consultants reviewing NDAs, MSAs, and vendor contracts every week.",
    features: [
      "100 contract analyses / month",
      "Custom policy & jurisdiction playbooks",
      "DOCX & print-ready report exports",
      "Zero-retention privacy toggle",
    ],
    cta: "Try Beta Free",
    highlighted: false,
  },
];

export function PricingPage({ onStartAnalyze }: PricingPageProps) {
  return (
    <section className="pricing-page">
      <div className="pricing-page__header">
        <p className="rl-section__eyebrow">pricing</p>
        <h1>Simple, transparent contract review tiers</h1>
        <p className="rl-header__subtitle">
          Contract Lens is currently free to use in open beta. Paid credit packs and saved workspaces
          are part of our upcoming Phase 2–3 rollout.
        </p>
      </div>

      <div className="pricing-grid">
        {PLANS.map((plan) => (
          <article
            key={plan.name}
            className={`pricing-card ${plan.highlighted ? "is-highlighted" : ""}`}
          >
            <div className="pricing-card__top">
              <span className="clause-type-tag">{plan.badge}</span>
              <h2>{plan.name}</h2>
              <div className="pricing-card__price">
                <strong>{plan.price}</strong>
                <span>{plan.cadence}</span>
              </div>
              <p className="pricing-card__desc">{plan.description}</p>
            </div>

            <ul className="pricing-card__features">
              {plan.features.map((feat) => (
                <li key={feat}>
                  <Check size={16} />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              className={`rl-button ${plan.highlighted ? "rl-button--primary" : ""}`}
              onClick={onStartAnalyze}
            >
              {plan.cta}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
