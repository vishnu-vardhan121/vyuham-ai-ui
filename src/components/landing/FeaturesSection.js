const modules = [
  {
    title: "Self Introduction",
    description:
      "Master “Tell me about yourself” with structure, clarity, and a stronger closing.",
  },
  {
    title: "HR Interview",
    description:
      "Practice strengths, weaknesses, role fit, and other common HR questions.",
  },
  {
    title: "Project Explanation",
    description:
      "Explain your project clearly — problem, stack, role, challenges, and deployment.",
  },
  {
    title: "Communication Trainer",
    description:
      "Improve fluency, grammar, fillers, and Telugu-to-English speaking practice.",
  },
  {
    title: "Full Mock Interview",
    description:
      "End-to-end simulation: intro, project, HR, and communication — like a real round.",
  },
];

export default function FeaturesSection() {
  return (
    <section id="features" className="scroll-mt-20 bg-white py-20 md:py-24">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
            Features
          </p>
          <h2 className="mt-2 text-3xl font-black text-[#0f172a] md:text-4xl">
            Five ways to get interview-ready
          </h2>
          <p className="mt-4 text-base font-medium leading-7 text-slate-600">
            Pick a focused practice mode or run a full mock interview when you
            are ready.
          </p>
        </div>

        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((module) => (
            <li
              key={module.title}
              className="rounded-2xl border border-slate-200 bg-slate-50/50 p-6 transition hover:border-indigo-200 hover:shadow-md"
            >
              <h3 className="text-lg font-bold text-[#0f172a]">{module.title}</h3>
              <p className="mt-2 text-sm font-medium leading-6 text-slate-600">
                {module.description}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
