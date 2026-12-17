import { useState, type DragEvent, type ChangeEvent } from "react";
import { UploadCloud } from "lucide-react";
import { MAX_FILE_SIZE_BYTES } from "../../api/analyzeContract";

interface UploadDropzoneProps {
  onFileSelected: (file: File) => Promise<void>;
  onLoadSample?: () => void;
  isBusy: boolean;
}

export function UploadDropzone({
  onFileSelected,
  onLoadSample,
  isBusy,
}: UploadDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  async function submitFile(file: File | null) {
    if (!file || isBusy) {
      return;
    }

    await onFileSelected(file);
  }

  function onInputChange(event: ChangeEvent<HTMLInputElement>) {
    void submitFile(event.target.files?.[0] ?? null);
    event.target.value = "";
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    void submitFile(event.dataTransfer.files?.[0] ?? null);
  }

  return (
    <section className="rl-upload">
      <label
        className={`rl-upload__dropzone ${isDragging ? "rl-upload__dropzone--active" : ""}`}
        htmlFor="contract-upload"
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDrop}
      >
        <UploadCloud className="rl-upload__icon" size={48} />
        <p className="rl-upload__eyebrow">upload</p>
        <h2>drop a contract pdf here</h2>
        <p className="rl-upload__copy">
          We validate the file type and size locally, then extract clauses,
          score risk, detect contradictions, and generate a summary report.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: "12px", marginTop: "16px" }}>
          <span className="rl-button rl-button--primary">
            {isBusy ? "analyzing..." : "choose pdf"}
          </span>
          {onLoadSample ? (
            <button
              type="button"
              className="rl-button"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onLoadSample();
              }}
              disabled={isBusy}
            >
              try sample contract
            </button>
          ) : null}
          <span className="rl-upload__hint">
            max {(MAX_FILE_SIZE_BYTES / (1024 * 1024)).toFixed(1).replace(/\.0$/, "")}mb
          </span>
        </div>
        <input
          id="contract-upload"
          type="file"
          accept=".pdf,application/pdf"
          onChange={onInputChange}
          disabled={isBusy}
        />
      </label>
    </section>
  );
}
