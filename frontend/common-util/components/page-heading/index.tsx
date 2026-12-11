type PageHeadingProps = {
  title: string;
  description: string;
};

export default function PageHeading({ title, description }: PageHeadingProps) {
  return (
    <div>
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="mt-1 text-sm text-slate-600">{description}</p>
    </div>
  );
}
