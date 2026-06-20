interface RiskCircleProps {
  score: 1 | 2 | 3 | 4 | 5;
}

export function RiskCircle({ score }: RiskCircleProps) {
  const tone = score >= 4 ? "high" : score === 3 ? "mid" : "low";

  return (
    <span className={`risk-circle risk-circle--${tone}`} aria-label={`Risk score: ${score} of 5`}>
      {score}
    </span>
  );
}
