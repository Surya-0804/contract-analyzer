interface LoadingStateProps {
  fileName: string | null;
}

export function LoadingState({ fileName }: LoadingStateProps) {
  return (
    <section className="state-card state-card--loading" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <div>
        <p className="eyebrow">Analyzing PDF</p>
        <h2>Reading clauses and scoring risk</h2>
        <p>
          {fileName
            ? `${fileName} is being processed.`
            : "Your document is being processed."}
        </p>
      </div>
    </section>
  );
}
