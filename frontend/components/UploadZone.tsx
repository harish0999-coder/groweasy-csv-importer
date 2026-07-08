"use client";

import { useCallback, useRef, useState } from "react";

interface UploadZoneProps {
  onFileSelected: (file: File) => void;
  isLoading: boolean;
  error: string | null;
}

export default function UploadZone({ onFileSelected, isLoading, error }: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files || files.length === 0) return;
      const file = files[0];
      if (!file.name.toLowerCase().endsWith(".csv")) {
        onFileSelected(file); // let parent surface a consistent error via API validation
        return;
      }
      onFileSelected(file);
    },
    [onFileSelected]
  );

  return (
    <div className="animate-riseIn">
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload CSV file"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`group relative flex cursor-pointer flex-col items-center justify-center gap-4 rounded-sm border-2 border-dashed px-8 py-20 text-center transition-colors ${
          isDragging
            ? "border-signal bg-signal/10"
            : "border-wire hover:border-signal/60 dark:border-wireLight/30"
        }`}
      >
        <div
          className={`flex h-14 w-14 items-center justify-center rounded-full border transition-colors ${
            isDragging ? "border-signal text-signal" : "border-wire text-wire dark:border-wireLight/40 dark:text-wireLight/60"
          }`}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M12 16V4M12 4L7 9M12 4l5 5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <div>
          <p className="font-display text-lg tracking-tight">
            {isLoading ? "Reading manifest…" : "Drop your CSV here"}
          </p>
          <p className="mt-1 font-body text-sm text-wire dark:text-wireLight/60">
            or click to browse · .csv up to 5MB · any column layout
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
          disabled={isLoading}
        />
      </div>

      {error && (
        <p role="alert" className="mt-3 font-mono text-sm text-warn">
          {error}
        </p>
      )}
    </div>
  );
}
