export default function QuestionBubble({ question }: { question: string }) {
  return (
    <div className="flex justify-end">
      <p className="max-w-[88%] rounded-2xl rounded-br-sm bg-slate-900 px-4 py-2.5 text-sm text-white sm:max-w-[80%]">
        {question}
      </p>
    </div>
  );
}
