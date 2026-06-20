interface LoadingStateProps {
  fileName: string | null;
}

export function LoadingState({ fileName }: LoadingStateProps) {
  return (
    <section className="rl-note rl-note--loading" aria-live="polite">
      <div>
        <p className="rl-section__eyebrow">analyzing pdf</p>
        <h2>reading clauses and scoring risk</h2>
        <p>
          {fileName
            ? `${fileName} is being processed.`
            : "Your document is being processed."}
        </p>
      </div>
      <div className="spinner" aria-hidden="true" />
    </section>
  );
}
