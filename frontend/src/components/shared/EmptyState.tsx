import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <section className="state-card state-card--empty">
      <div>
        <p className="eyebrow">No data</p>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {action ? <div className="state-card__actions">{action}</div> : null}
    </section>
  );
}
