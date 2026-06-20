import { useState, type DragEvent, type ChangeEvent } from "react";

interface UploadDropzoneProps {
  onFileSelected: (file: File) => Promise<void>;
  isBusy: boolean;
}

export function UploadDropzone({
  onFileSelected,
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
    <section className="upload-card">
      <label
        className={`dropzone ${isDragging ? "dropzone--active" : ""}`}
        htmlFor="contract-upload"
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDrop}
      >
        <div className="dropzone__badge">PDF only</div>
        <h2>Drop a contract PDF here</h2>
        <p>
          We validate the file type and size locally, then run the analysis flow
          against the current mock response.
        </p>
        <div className="dropzone__actions">
          <span className="button button--primary">
            {isBusy ? "Analyzing..." : "Choose PDF"}
          </span>
          <span className="dropzone__hint">Max 10MB</span>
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
