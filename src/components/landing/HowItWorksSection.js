const steps = [
  {
    step: "01",
    title: "Choose a practice mode",
    description:
      "Select self intro, HR, project explanation, communication, or a full mock interview.",
  },
  {
    step: "02",
    title: "Talk with the AI trainer",
    description:
      "Use your microphone for a live voice session. The AI asks questions like a real interviewer.",
  },
  {
    step: "03",
    title: "Review and improve",
    description:
      "Get scores, strengths, weak areas, and improved answer suggestions after each session.",
  },
];

export default function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 border-y border-slate-100 bg-slate-50 py-20 md:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
            How it works
          </p>
          <h2 className="mt-2 text-3xl font-black text-[#0f172a] md:text-4xl">
            Simple flow, real practice
          </h2>
        </div>

        <ol className="mt-12 grid gap-8 md:grid-cols-3">
          {steps.map((item) => (
            <li key={item.step} className="relative">
              <span className="text-4xl font-black text-indigo-200">
                {item.step}
              </span>
              <h3 className="mt-3 text-lg font-bold text-[#0f172a]">
                {item.title}
              </h3>
              <p className="mt-2 text-sm font-medium leading-6 text-slate-600">
                {item.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
