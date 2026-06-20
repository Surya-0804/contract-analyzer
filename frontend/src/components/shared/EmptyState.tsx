import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <section className="rl-note rl-note--empty">
      <div>
        <p className="rl-section__eyebrow">no data</p>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {action ? <div className="rl-note__actions">{action}</div> : null}
    </section>
  );
}
