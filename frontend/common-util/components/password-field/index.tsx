"use client";

import { useState } from "react";
import { EyeIcon, EyeOffIcon } from "./icons";

type PasswordFieldProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
};

export default function PasswordField({ label, hint, ...props }: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div>
      <label className="block">
        <span className="block text-sm font-medium text-slate-700">{label}</span>
        <div className="relative mt-1">
          <input
            {...props}
            type={isVisible ? "text" : "password"}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 pr-10 text-sm outline-none transition focus:border-slate-900"
          />
          <button
            type="button"
            onClick={() => setIsVisible(!isVisible)}
            aria-label={isVisible ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition hover:text-slate-700"
          >
            {isVisible ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        </div>
      </label>
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </div>
  );
}
