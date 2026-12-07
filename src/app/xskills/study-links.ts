import { xSkillUrl } from "@/content/site";

export const assetPath = "/assets/xskill-launch";

export const studyUrls = {
  cbse8: new URL("notes?category=cbse-8", xSkillUrl).href,
  cbse11: new URL("notes?category=cbse-11", xSkillUrl).href,
  cbse12: new URL("notes?category=cbse-12", xSkillUrl).href,
  programming: new URL("notes?category=beginner", xSkillUrl).href,
  cNotes: new URL("notes/c-for-beginners", xSkillUrl).href,
  books: new URL("books", xSkillUrl).href,
  papers: new URL("pyq", xSkillUrl).href,
  practice: new URL("practice", xSkillUrl).href,
};
