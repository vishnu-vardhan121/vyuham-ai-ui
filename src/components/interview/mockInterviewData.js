export const TOPICS = [
  {
    id: "react",
    title: "React Developer",
    subtitle: "Hooks, state, components, performance",
  },
  {
    id: "javascript",
    title: "JavaScript Developer",
    subtitle: "ES6+, async, closures, browser APIs",
  },
  {
    id: "python",
    title: "Python Developer",
    subtitle: "Core Python, frameworks, APIs",
  },
  {
    id: "java",
    title: "Java Developer",
    subtitle: "OOP, Spring, multithreading",
  },
  {
    id: "dsa",
    title: "DSA & Algorithms",
    subtitle: "Data structures and problem solving",
  },
  {
    id: "node",
    title: "Node.js Developer",
    subtitle: "Express, APIs, async patterns",
  },
  {
    id: "system-design",
    title: "System Design",
    subtitle: "Scalability, architecture, trade-offs",
  },
  {
    id: "hr",
    title: "HR & Behavioral",
    subtitle: "Behavioral questions and communication",
  },
  {
    id: "fullstack",
    title: "Full Stack",
    subtitle: "Frontend, backend, databases",
  },
  {
    id: "gen-ai",
    title: "Generative AI",
    subtitle: "LLMs, RAG, agents, prompt design",
  },
];

export function getTopicById(id = "") {
  return TOPICS.find((topic) => topic.id === id) || TOPICS[0];
}
