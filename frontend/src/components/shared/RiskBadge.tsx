interface RiskBadgeProps {
  score: 1 | 2 | 3 | 4 | 5;
}

export function RiskBadge({ score }: RiskBadgeProps) {
  const tone = score >= 4 ? "high" : score === 3 ? "mid" : "low";

  return <span className={`risk-badge risk-badge--${tone}`}>Risk {score}</span>;
}
