interface RiskBadgeProps {
  score: number;
}

export function RiskBadge({ score }: RiskBadgeProps) {
  let variantClass = "risk-badge--low";
  if (score >= 4) {
    variantClass = "risk-badge--high";
  } else if (score === 3) {
    variantClass = "risk-badge--mid";
  }

  return (
    <div
      className={`risk-badge ${variantClass}`}
      aria-label={`Risk score: ${score} of 5`}
      title={`Risk score: ${score} of 5`}
    >
      {score}
    </div>
  );
}
