export type LandingNavLink = { href: string; label: string };

export const NAV_LINKS: LandingNavLink[] = [
  { href: "#features", label: "Features" },
  { href: "#demo", label: "Demo" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#faq", label: "FAQ" },
];

export type FeatureTone = "green" | "yellow" | "pink" | "lavender" | "mint" | "peach";
export type FeatureShape = "burst" | "blob" | "squiggle" | "half";

export type Feature = {
  id: string;
  /** Small pill above the title. */
  tag: string;
  /** First line of the title, in Sour Gummy Black. */
  title: string;
  /** Second line of the title, in the lighter Sour Gummy weight. */
  accent: string;
  body: string;
  tone: FeatureTone;
  shape: FeatureShape;
  /** Spans two columns on wider screens. */
  wide?: boolean;
};

export const FEATURES: Feature[] = [
  {
    id: "classes",
    tag: "Set up once",
    title: "Classes",
    accent: "that stay organised",
    body: "Set up each class once, with its schedule and its students, and keep it tidy all term.",
    tone: "green",
    shape: "blob",
    wide: true,
  },
  {
    id: "students",
    tag: "One list",
    title: "Students",
    accent: "and their parents",
    body: "Profiles, parent contacts and class enrolments in one searchable list.",
    tone: "lavender",
    shape: "squiggle",
  },
  {
    id: "schedule",
    tag: "Desktop & phone",
    title: "Your week",
    accent: "at a glance",
    body: "See every lesson in one clear weekly view.",
    tone: "mint",
    shape: "burst",
  },
  {
    id: "tuition",
    tag: "Owed & paid",
    title: "Tuition",
    accent: "without spreadsheets",
    body: "Keep track of what is owed and what has been paid for every student.",
    tone: "yellow",
    shape: "half",
    wide: true,
  },
  {
    id: "attendance",
    tag: "One tap",
    title: "Attendance",
    accent: "in a tap",
    body: "Note who came, who was away and who needs a make-up lesson.",
    tone: "pink",
    shape: "burst",
  },
  {
    id: "messages",
    tag: "Stay in touch",
    title: "Messages",
    accent: "close to each student",
    body: "Keep updates and notes next to each student and their parents.",
    tone: "peach",
    shape: "blob",
  },
];

export type Step = { id: string; title: string; body: string };

export const STEPS: Step[] = [
  {
    id: "create",
    title: "Create your classes",
    body: "Add the classes you teach and set when they meet.",
  },
  {
    id: "enrol",
    title: "Add and enrol students",
    body: "Save each student with a parent contact, then enrol them in a class.",
  },
  {
    id: "teach",
    title: "Teach, track, repeat",
    body: "Mark attendance and follow tuition while MeoDesk keeps the schedule.",
  },
];

export type Faq = { id: string; question: string; answer: string };

export const FAQS: Faq[] = [
  {
    id: "who",
    question: "Who is MeoDesk for?",
    answer:
      "Private tutors and small tutoring groups who want one place for classes, students, schedules and tuition.",
  },
  {
    id: "what",
    question: "What can I manage with it?",
    answer:
      "Classes, students and their enrolments, the weekly schedule, attendance, tuition and messages. Features are being added step by step.",
  },
  {
    id: "students",
    question: "Do my students need an account?",
    answer:
      "Students can create their own account to see their schedule and balance. Tutors keep full control of the classes.",
  },
  {
    id: "start",
    question: "How do I get started?",
    answer:
      "Create an account, choose the tutor role and add your first class. You can invite students once it is set up.",
  },
];

export type DemoStep = {
  id: "schedule" | "attendance" | "fees" | "student";
  title: string;
  body: string;
};

export const DEMO_STEPS: DemoStep[] = [
  {
    id: "schedule",
    title: "Add a session",
    body: "Click Schedule lessons, pick the class and time, check for conflicts, then confirm. The lesson lands straight on your week.",
  },
  {
    id: "attendance",
    title: "Take attendance",
    body: "Mark each student present or absent in one tap, then save. No paper register to lose.",
  },
  {
    id: "fees",
    title: "Track the fee",
    body: "Each lesson adds to the month's fee. Click Mark as paid when the money arrives and the balance clears.",
  },
  {
    id: "student",
    title: "Your student sees it",
    body: "Students open their own view and see their next lesson, without a single message from you.",
  },
];
