type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "quiet";
};

const variantStyles = {
  primary: "bg-slate-900 text-white hover:bg-slate-800",
  quiet: "text-slate-500 hover:text-slate-900",
};

export function Button({ variant = "primary", className = "", ...props }: ButtonProps) {
  const base =
    variant === "primary"
      ? "rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50"
      : "text-sm disabled:opacity-50";

  return <button className={`${base} ${variantStyles[variant]} ${className}`} {...props} />;
}
