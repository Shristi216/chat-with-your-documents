"use client";

import { useRef } from "react";

type UploadButtonProps = {
  isUploading: boolean;
  onFileChosen: (file: File) => Promise<void>;
};

export function UploadButton({ isUploading, onFileChosen }: UploadButtonProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    await onFileChosen(file);

    // Clearing the input allows the same file to be picked again, which is how
    // a user uploads a corrected version of a document.
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <label className="cursor-pointer rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
      {isUploading ? "Uploading" : "Upload PDF"}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf"
        onChange={handleChange}
        disabled={isUploading}
        className="hidden"
      />
    </label>
  );
}
