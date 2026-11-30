export type PromptCategory =
  | "Everyday"
  | "Interview"
  | "Workplace"
  | "Storytelling";

export interface QuickResponsePrompt {
  id: string;
  category: PromptCategory;
  question: string;
  starterHint: string;
}

export const QUICK_RESPONSE_PROMPTS: QuickResponsePrompt[] = [
  {
    id: "ev-1",
    category: "Everyday",
    question: "What is the first thing you did after waking up today?",
    starterHint: "This morning I started by…",
  },
  {
    id: "ev-2",
    category: "Everyday",
    question: "Describe your favorite meal and why you love it.",
    starterHint: "One meal I never get tired of is…",
  },
  {
    id: "ev-3",
    category: "Everyday",
    question: "What app on your phone do you use most, and how does it help you?",
    starterHint: "The app I rely on most every day is…",
  },
  {
    id: "ev-4",
    category: "Everyday",
    question: "How do you usually unwind after a long, exhausting day?",
    starterHint: "Whenever I have a draining day, I usually…",
  },
  {
    id: "in-1",
    category: "Interview",
    question: "Tell me a little bit about yourself and what you focus on right now.",
    starterHint: "Right now my main focus is…",
  },
  {
    id: "in-2",
    category: "Interview",
    question: "Walk me through a tough problem you solved recently.",
    starterHint: "Recently I ran into an issue where…",
  },
  {
    id: "in-3",
    category: "Interview",
    question: "What is one strength your teammates rely on you for?",
    starterHint: "People I work with usually count on me to…",
  },
  {
    id: "in-4",
    category: "Interview",
    question: "Why are you excited about taking on a bigger challenge next?",
    starterHint: "I am looking for a role where I can…",
  },
  {
    id: "wk-1",
    category: "Workplace",
    question: "Give a crisp 15-second daily standup update on what you are working on.",
    starterHint: "Yesterday I wrapped up…, and today I am…",
  },
  {
    id: "wk-2",
    category: "Workplace",
    question: "How would you politely push back on an unrealistic project deadline?",
    starterHint: "I want to make sure we deliver this well, so…",
  },
  {
    id: "wk-3",
    category: "Workplace",
    question: "Explain a complex idea from your field to someone completely new to it.",
    starterHint: "The simplest way to picture this is…",
  },
  {
    id: "wk-4",
    category: "Workplace",
    question: "Summarize the single most important priority for your week.",
    starterHint: "If I only finish one thing this week, it will be…",
  },
  {
    id: "st-1",
    category: "Storytelling",
    question: "Share a small unexpected moment that made you smile recently.",
    starterHint: "A few days ago something funny happened…",
  },
  {
    id: "st-2",
    category: "Storytelling",
    question: "Describe a place you visited that felt unforgettable.",
    starterHint: "One place that always stays in my mind is…",
  },
  {
    id: "st-3",
    category: "Storytelling",
    question: "Talk about a skill you struggled with at first but improved through practice.",
    starterHint: "When I first started practicing…, it felt…",
  },
  {
    id: "st-4",
    category: "Storytelling",
    question: "If you had an unexpected free afternoon right now, how would you spend it?",
    starterHint: "If my afternoon suddenly opened up, I would…",
  },
];
