type AuthTabsProps = {
  isNewAccount: boolean;
  onChange: (isNewAccount: boolean) => void;
};

export default function AuthTabs({ isNewAccount, onChange }: AuthTabsProps) {
  const tabClass = (isActive: boolean) =>
    `flex-1 rounded-md py-2 text-sm font-medium transition ${
      isActive ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
    }`;

  return (
    <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
      <button type="button" onClick={() => onChange(false)} className={tabClass(!isNewAccount)}>
        Sign in
      </button>
      <button type="button" onClick={() => onChange(true)} className={tabClass(isNewAccount)}>
        Create account
      </button>
    </div>
  );
}
