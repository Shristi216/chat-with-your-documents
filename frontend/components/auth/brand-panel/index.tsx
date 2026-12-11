const POINTS = [
  "Answers cite the document and page they came from",
  "If your files do not cover it, you are told so",
  "Your documents stay yours, and deleting removes everything",
];

export default function BrandPanel() {
  return (
    <div className="hidden flex-col justify-center bg-slate-900 px-12 text-white lg:flex">
      <h1 className="text-3xl font-semibold leading-tight">
        Chat with your
        <br />
        documents
      </h1>
      <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
        Upload contracts, policies or manuals and ask questions in plain language.
      </p>

      <ul className="mt-10 space-y-3">
        {POINTS.map((point) => (
          <li key={point} className="flex gap-3 text-sm text-slate-300">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500" />
            {point}
          </li>
        ))}
      </ul>
    </div>
  );
}
