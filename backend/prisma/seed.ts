import { PrismaClient, Difficulty } from "@prisma/client";

const prisma = new PrismaClient();

interface SeedSentence {
  text: string;
  difficulty: Difficulty;
}

interface SeedTopic {
  slug: string;
  name: string;
  description: string;
  icon: string;
  sortOrder: number;
  sentences: SeedSentence[];
}

function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

const TOPICS_DATA: SeedTopic[] = [
  {
    slug: "daily-life",
    name: "Daily Life",
    description:
      "Everyday routines, personal plans, errands, and natural expressions you use from morning to evening.",
    icon: "Sun",
    sortOrder: 1,
    sentences: [
      { text: "I want to improve my English speaking skills.", difficulty: Difficulty.BEGINNER },
      { text: "Let me grab a quick coffee before we start.", difficulty: Difficulty.BEGINNER },
      { text: "I usually wake up early and go for a short walk.", difficulty: Difficulty.BEGINNER },
      { text: "Could you remind me to pick up groceries on my way home?", difficulty: Difficulty.BEGINNER },
      { text: "Traffic was surprisingly light this morning, so I arrived twenty minutes early.", difficulty: Difficulty.INTERMEDIATE },
      { text: "I have been trying to keep my evenings free so I can cook a proper dinner.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Whenever my schedule gets hectic, writing down three priorities keeps me grounded.", difficulty: Difficulty.INTERMEDIATE },
      { text: "We decided to rearrange the living room to bring more natural light inside.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Building a consistent morning routine takes patience, yet it transforms how calmly you handle unexpected disruptions.", difficulty: Difficulty.ADVANCED },
      { text: "Even on exhausting weekdays, setting aside fifteen quiet minutes without screens helps me reset my focus completely.", difficulty: Difficulty.ADVANCED },
    ],
  },
  {
    slug: "communication",
    name: "Communication",
    description:
      "Clarifying ideas, active listening, phrasing disagreements diplomatically, and expressing yourself clearly.",
    icon: "MessageSquare",
    sortOrder: 2,
    sentences: [
      { text: "Could you explain that idea one more time?", difficulty: Difficulty.BEGINNER },
      { text: "I appreciate how clearly you shared your thoughts.", difficulty: Difficulty.BEGINNER },
      { text: "Let us make sure we are on the same page.", difficulty: Difficulty.BEGINNER },
      { text: "Please let me know if anything sounds unclear.", difficulty: Difficulty.BEGINNER },
      { text: "Before we jump to a conclusion, I would love to hear everyone else's perspective.", difficulty: Difficulty.INTERMEDIATE },
      { text: "If I understand you correctly, our main concern is timing rather than overall scope.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Asking thoughtful follow-up questions shows that you are genuinely engaged in the conversation.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Sometimes a brief two-minute phone call resolves confusion faster than ten back-and-forth messages.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Effective communicators adapt their phrasing to the listener without sacrificing precision, warmth, or honesty.", difficulty: Difficulty.ADVANCED },
      { text: "When addressing sensitive feedback, separating observable actions from personal assumptions keeps the dialogue constructive.", difficulty: Difficulty.ADVANCED },
    ],
  },
  {
    slug: "business-career",
    name: "Business & Career",
    description:
      "Meetings, project updates, interviews, collaboration, and confident workplace articulation.",
    icon: "Briefcase",
    sortOrder: 3,
    sentences: [
      { text: "I am ready to walk you through our latest update.", difficulty: Difficulty.BEGINNER },
      { text: "Our team finished the first milestone ahead of schedule.", difficulty: Difficulty.BEGINNER },
      { text: "Let us schedule a brief check-in for tomorrow morning.", difficulty: Difficulty.BEGINNER },
      { text: "Thank you for taking the time to review my proposal.", difficulty: Difficulty.BEGINNER },
      { text: "We identified two key bottlenecks and already drafted a practical plan to resolve them.", difficulty: Difficulty.INTERMEDIATE },
      { text: "In my previous role, I led cross-functional projects that improved customer onboarding speed.", difficulty: Difficulty.INTERMEDIATE },
      { text: "To stay within budget, we should prioritize features that deliver measurable value first.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Could we align on clear ownership and realistic deadlines before wrapping up this meeting?", difficulty: Difficulty.INTERMEDIATE },
      { text: "Sustained career growth rarely comes from working longer hours; it comes from solving higher-leverage problems consistently.", difficulty: Difficulty.ADVANCED },
      { text: "Rather than presenting isolated metrics, framing the quarterly results around strategic tradeoffs made the executive review far more decisive.", difficulty: Difficulty.ADVANCED },
    ],
  },
  {
    slug: "education",
    name: "Education",
    description:
      "Learning strategies, academic discussions, study habits, curiosity, and explaining complex topics.",
    icon: "GraduationCap",
    sortOrder: 4,
    sentences: [
      { text: "Practice every day makes difficult concepts feel familiar.", difficulty: Difficulty.BEGINNER },
      { text: "I enjoy learning new things with a study partner.", difficulty: Difficulty.BEGINNER },
      { text: "This chapter explains the main theory with helpful examples.", difficulty: Difficulty.BEGINNER },
      { text: "Taking clear notes helps me remember important details.", difficulty: Difficulty.BEGINNER },
      { text: "Teaching a concept aloud in simple words quickly reveals any gaps in your understanding.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Short, focused review sessions spread across the week are far more effective than cramming overnight.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Our seminar sparked a lively debate about how research methods shape the conclusions we draw.", difficulty: Difficulty.INTERMEDIATE },
      { text: "I prefer breaking complex assignments into smaller milestones so progress stays visible.", difficulty: Difficulty.INTERMEDIATE },
      { text: "True mastery emerges when curiosity outweighs the fear of making mistakes during deliberate, structured practice.", difficulty: Difficulty.ADVANCED },
      { text: "Interdisciplinary coursework encourages students to connect analytical reasoning with real-world nuance rather than memorizing isolated facts.", difficulty: Difficulty.ADVANCED },
    ],
  },
  {
    slug: "technology",
    name: "Technology",
    description:
      "Software, digital workflows, AI, product design, and explaining technical ideas cleanly.",
    icon: "Cpu",
    sortOrder: 5,
    sentences: [
      { text: "The new update makes the app noticeably faster.", difficulty: Difficulty.BEGINNER },
      { text: "Let me share my screen so you can see the issue.", difficulty: Difficulty.BEGINNER },
      { text: "Good software should feel intuitive from the first click.", difficulty: Difficulty.BEGINNER },
      { text: "We fixed the bug and deployed the patch this afternoon.", difficulty: Difficulty.BEGINNER },
      { text: "Automating repetitive checks saved our engineering team hours of manual testing every week.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Before adopting a new framework, we should evaluate how easily the team can maintain it.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Clean architecture separates core business logic from visual details so changes stay predictable.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Privacy and performance are both critical when designing products people rely on daily.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Thoughtful engineering balances immediate user delight with long-term resilience, observability, and simplicity under load.", difficulty: Difficulty.ADVANCED },
      { text: "As artificial intelligence reshapes modern interfaces, human judgment and clear communication remain indispensable for building trustworthy systems.", difficulty: Difficulty.ADVANCED },
    ],
  },
  {
    slug: "travel",
    name: "Travel",
    description:
      "Navigating airports, discovering new cities, booking plans, and sharing travel stories.",
    icon: "Compass",
    sortOrder: 6,
    sentences: [
      { text: "Excuse me, which gate does the flight depart from?", difficulty: Difficulty.BEGINNER },
      { text: "We booked a quiet hotel near the train station.", difficulty: Difficulty.BEGINNER },
      { text: "I love exploring local markets whenever I visit a new city.", difficulty: Difficulty.BEGINNER },
      { text: "Could you recommend a good place for dinner nearby?", difficulty: Difficulty.BEGINNER },
      { text: "Packing only a carry-on bag made transferring between trains completely effortless.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Our afternoon ferry was delayed by fog, so we spent an extra hour strolling along the harbor.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Learning a handful of polite phrases in the local language always opens warmer conversations.", difficulty: Difficulty.INTERMEDIATE },
      { text: "We skipped the crowded tourist spots and found a tiny bakery tucked down a side street.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Slowing down to observe ordinary neighborhood rhythms often leaves richer memories than rushing through a checklist of landmarks.", difficulty: Difficulty.ADVANCED },
      { text: "Navigating unexpected itinerary changes with humor and flexibility turns minor travel setbacks into stories worth retelling.", difficulty: Difficulty.ADVANCED },
    ],
  },
  {
    slug: "health-lifestyle",
    name: "Health & Lifestyle",
    description:
      "Fitness, sleep, nutrition, mental clarity, and sustainable daily habits.",
    icon: "HeartPulse",
    sortOrder: 7,
    sentences: [
      { text: "Drinking enough water keeps my energy steady all day.", difficulty: Difficulty.BEGINNER },
      { text: "I feel much calmer after a thirty-minute evening run.", difficulty: Difficulty.BEGINNER },
      { text: "Getting eight hours of sleep makes a huge difference.", difficulty: Difficulty.BEGINNER },
      { text: "Stretching between work sessions helps relieve shoulder tension.", difficulty: Difficulty.BEGINNER },
      { text: "Small sustainable habits always outperform extreme routines that burn you out in two weeks.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Stepping outside for fresh air after lunch clears my mind better than another cup of espresso.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Preparing simple, balanced meals on Sunday evening removes guesswork during busy workdays.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Listening to your body and taking rest days seriously prevents avoidable injuries.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Long-term vitality depends less on occasional bursts of intensity and more on consistent sleep, movement, and deliberate recovery.", difficulty: Difficulty.ADVANCED },
      { text: "Protecting mental bandwidth by creating clear boundaries between work and rest has become essential for modern well-being.", difficulty: Difficulty.ADVANCED },
    ],
  },
  {
    slug: "personal-development",
    name: "Personal Development",
    description:
      "Goal setting, discipline, reflection, resilience, and continuous self-improvement.",
    icon: "Sparkles",
    sortOrder: 8,
    sentences: [
      { text: "Small daily improvements add up to remarkable results.", difficulty: Difficulty.BEGINNER },
      { text: "I want to stay consistent even when motivation fades.", difficulty: Difficulty.BEGINNER },
      { text: "Every mistake teaches me something useful for next time.", difficulty: Difficulty.BEGINNER },
      { text: "Setting clear goals helps me use my time wisely.", difficulty: Difficulty.BEGINNER },
      { text: "Measuring progress against your past self keeps confidence grounded and constructive.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Stepping slightly outside your comfort zone every week builds fluency faster than waiting to feel ready.", difficulty: Difficulty.INTERMEDIATE },
      { text: "A quick weekly reflection helps me notice which habits are working and what needs adjustment.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Saying no to distractions is often the hardest part of honoring your biggest commitments.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Real confidence is rarely built through positive slogans alone; it is earned through repeated evidence of keeping promises to yourself.", difficulty: Difficulty.ADVANCED },
      { text: "Cultivating patience alongside ambition allows you to enjoy the craft of daily practice without losing sight of long-term excellence.", difficulty: Difficulty.ADVANCED },
    ],
  },
  {
    slug: "social-conversations",
    name: "Social Conversations",
    description:
      "Warm introductions, small talk, storytelling, invitations, and effortless social flow.",
    icon: "Users",
    sortOrder: 9,
    sentences: [
      { text: "It is so nice to finally meet you in person.", difficulty: Difficulty.BEGINNER },
      { text: "How has your week been going so far?", difficulty: Difficulty.BEGINNER },
      { text: "What kind of books or podcasts have you enjoyed lately?", difficulty: Difficulty.BEGINNER },
      { text: "We should catch up over lunch sometime next week.", difficulty: Difficulty.BEGINNER },
      { text: "That reminds me of a hilarious weekend trip my friends and I took last summer.", difficulty: Difficulty.INTERMEDIATE },
      { text: "I love hearing how people ended up choosing their current path or favorite hobbies.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Thanks again for hosting tonight; the food and conversation were both wonderful.", difficulty: Difficulty.INTERMEDIATE },
      { text: "You have a great knack for putting everyone in the room at ease right away.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Memorable conversations happen when curiosity flows naturally in both directions and neither person feels rushed to perform.", difficulty: Difficulty.ADVANCED },
      { text: "Knowing when to share a personal anecdote and when to simply listen with genuine presence turns casual acquaintances into lasting friendships.", difficulty: Difficulty.ADVANCED },
    ],
  },
  {
    slug: "public-speaking",
    name: "Public Speaking",
    description:
      "Presentations, vocal pacing, commanding attention, storytelling, and crisp articulation.",
    icon: "Mic",
    sortOrder: 10,
    sentences: [
      { text: "Good morning everyone, and thank you for joining us today.", difficulty: Difficulty.BEGINNER },
      { text: "Today I want to share three simple lessons with you.", difficulty: Difficulty.BEGINNER },
      { text: "Let me illustrate this point with a quick story.", difficulty: Difficulty.BEGINNER },
      { text: "Thank you for listening, and I welcome your questions.", difficulty: Difficulty.BEGINNER },
      { text: "Pausing briefly before a key statement gives your audience a moment to absorb the message.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Speaking with steady rhythm and clear articulation commands more attention than rushing through slides.", difficulty: Difficulty.INTERMEDIATE },
      { text: "When you open with a relatable question, listeners lean in from the very first sentence.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Strong endings echo your central theme and leave the audience with one clear takeaway.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Confident delivery is not about eliminating nervous energy completely; it is about channeling that focus into vocal clarity and presence.", difficulty: Difficulty.ADVANCED },
      { text: "The most persuasive speakers pair disciplined pacing with vivid, concrete examples that transform abstract ideas into immediate conviction.", difficulty: Difficulty.ADVANCED },
    ],
  },
  {
    slug: "articulation-drills",
    name: "Articulation & Clarity",
    description:
      "Targeted tongue-and-mouth drills for tricky consonant clusters, th/s, v/w, and crisp fast contractions.",
    icon: "AudioWaveform",
    sortOrder: 11,
    sentences: [
      { text: "Think through three thoughtful themes this Thursday.", difficulty: Difficulty.BEGINNER },
      { text: "Very vivid voices vibrate smoothly with warm rhythm.", difficulty: Difficulty.BEGINNER },
      { text: "She specifically asked for fresh statistics on Friday.", difficulty: Difficulty.BEGINNER },
      { text: "We would have finished earlier if we had started together.", difficulty: Difficulty.BEGINNER },
      { text: "Actually, I specifically scheduled three thorough walkthroughs for Thursday afternoon.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Clear consonant endings make fast conversational English noticeably easier to follow.", difficulty: Difficulty.INTERMEDIATE },
      { text: "They should have verified whether the weather would worsen before leaving.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Strong breathing control supports smooth phrasing through long multi-syllable expressions.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Articulating subtle distinctions between similar vowels and crisp final consonants dramatically elevates executive clarity under pressure.", difficulty: Difficulty.ADVANCED },
      { text: "Practicing deliberate pronunciation of complex clusters like strengths, sixths, and comfortably removes physical mouth hesitation permanently.", difficulty: Difficulty.ADVANCED },
    ],
  },
  {
    slug: "real-life-scenarios",
    name: "Real-Life Scenarios",
    description:
      "High-pressure real scripts for job interviews, daily standups, client calls, and diplomatic meetings.",
    icon: "BriefcaseBusiness",
    sortOrder: 12,
    sentences: [
      { text: "Thanks for having me today; I am excited to discuss this role.", difficulty: Difficulty.BEGINNER },
      { text: "Yesterday I wrapped up the API tests and today I am starting the UI.", difficulty: Difficulty.BEGINNER },
      { text: "Hi, I have a reservation under my name for two nights.", difficulty: Difficulty.BEGINNER },
      { text: "Could we pause for a moment to align on the next action items?", difficulty: Difficulty.BEGINNER },
      { text: "That is a fair point, though I think phasing the rollout reduces our operational risk.", difficulty: Difficulty.INTERMEDIATE },
      { text: "In my last project, I turned a delayed launch around by simplifying the onboarding flow.", difficulty: Difficulty.INTERMEDIATE },
      { text: "I want to flag one potential blocker early so the team has time to adjust smoothly.", difficulty: Difficulty.INTERMEDIATE },
      { text: "Let me summarize what we agreed on so everyone leaves this call with total clarity.", difficulty: Difficulty.INTERMEDIATE },
      { text: "While I appreciate the urgency behind that proposal, investing two extra days in architecture now will prevent costly regressions later.", difficulty: Difficulty.ADVANCED },
      { text: "Looking ahead to the next quarter, my priority is scaling measurable impact while mentoring teammates to take fuller ownership.", difficulty: Difficulty.ADVANCED },
    ],
  },
];

async function main() {
  console.log("Seeding topics and curated sentences...");

  for (const topicData of TOPICS_DATA) {
    const topic = await prisma.topic.upsert({
      where: { slug: topicData.slug },
      update: {
        name: topicData.name,
        description: topicData.description,
        icon: topicData.icon,
        sortOrder: topicData.sortOrder,
      },
      create: {
        slug: topicData.slug,
        name: topicData.name,
        description: topicData.description,
        icon: topicData.icon,
        sortOrder: topicData.sortOrder,
      },
    });

    const existingSentences = await prisma.sentence.findMany({
      where: { topicId: topic.id, isCustom: false },
      select: { text: true },
    });
    const existingSet = new Set(existingSentences.map((s) => s.text));

    const toInsert = topicData.sentences
      .filter((s) => !existingSet.has(s.text))
      .map((s) => ({
        topicId: topic.id,
        text: s.text,
        difficulty: s.difficulty,
        wordCount: countWords(s.text),
        isCustom: false,
      }));

    if (toInsert.length > 0) {
      await prisma.sentence.createMany({ data: toInsert });
    }
  }

  const [topicCount, sentenceCount] = await Promise.all([
    prisma.topic.count(),
    prisma.sentence.count({ where: { isCustom: false } }),
  ]);

  console.log(`Seed complete: ${topicCount} topics, ${sentenceCount} curated sentences.`);
}

main()
  .catch((err) => {
    console.error("Error seeding database:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
