import { xSkillUrl } from "@/content/site";

export { xSkillUrl };
export const assetPath = "/assets/xskill-launch";

export const xSkillFacts = {
  subjectsCount: 22,
  notesCount: 955,
  quizzesCount: 691,
  timedMocksCount: 10,
  practiceDecksCount: 22,
  gradedQuestionsCount: 2961,
  officialPapersCount: 128,
  markingKeysCount: 124,
  booksCount: 41,
  freeBooksCount: 20,
  readingRoomsCount: 3,
  shelves: {
    class8: 157,
    class11: 351,
    class12: 312,
    programming: 135,
  },
} as const;

export const studyUrls = {
  cbse8: new URL("notes?category=cbse-8", xSkillUrl).href,
  cbse11: new URL("notes?category=cbse-11", xSkillUrl).href,
  cbse12: new URL("notes?category=cbse-12", xSkillUrl).href,
  programming: new URL("notes?category=beginner", xSkillUrl).href,
  cNotes: new URL("notes/c-for-beginners", xSkillUrl).href,
  notes: new URL("notes", xSkillUrl).href,
  books: new URL("books", xSkillUrl).href,
  schoolBooks: new URL("books?room=cbse", xSkillUrl).href,
  computingBooks: new URL("books?room=cse", xSkillUrl).href,
  studyBooks: new URL("books#shelf-section-best-focus", xSkillUrl).href,
  readingRooms: new URL("books/3d", xSkillUrl).href,
  papers: new URL("pyq", xSkillUrl).href,
  paperTracks: {
    cbse10: new URL("pyq?track=cbse-10", xSkillUrl).href,
    cbse12: new URL("pyq?track=cbse-12", xSkillUrl).href,
    jee: new URL("pyq?track=jee-exemplar", xSkillUrl).href,
    gate: new URL("pyq?track=gate-cse", xSkillUrl).href,
  },
  practice: new URL("practice", xSkillUrl).href,
  studio: new URL("dashboard", xSkillUrl).href,
  analytics: new URL("dashboard?tab=analytics", xSkillUrl).href,
  shareCards: new URL("dashboard?tab=share", xSkillUrl).href,
  timetable: new URL("timetable", xSkillUrl).href,
  vault: new URL("vault", xSkillUrl).href,
  about: new URL("about", xSkillUrl).href,
} as const;
