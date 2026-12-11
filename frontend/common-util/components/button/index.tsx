type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "quiet";
};

const variantStyles = {
  primary: "rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-50",
  quiet: "text-sm text-slate-500 transition hover:text-slate-900 disabled:opacity-50",
};

export default function Button({ variant = "primary", className = "", ...props }: ButtonProps) {
  return <button className={`${variantStyles[variant]} ${className}`} {...props} />;
}
