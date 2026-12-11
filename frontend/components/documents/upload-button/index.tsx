"use client";

import { useRef } from "react";

type UploadButtonProps = {
  isUploading: boolean;
  onFilesChosen: (files: File[]) => Promise<void>;
};

export default function UploadButton({ isUploading, onFilesChosen }: UploadButtonProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;

    await onFilesChosen(files);

    // Clearing the input allows the same file to be picked again, which is how
    // a user uploads a corrected version of a document.
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <label className="w-fit cursor-pointer rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800">
      {isUploading ? "Uploading" : "Upload PDFs"}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf"
        multiple
        onChange={handleChange}
        disabled={isUploading}
        className="hidden"
      />
    </label>
  );
}
