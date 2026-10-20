import "server-only";

// Owner-supplied assignments, 19 October 2026. This is not proof of a completed
// human review or individual publication consent. Used only in local review DTOs.
export const editorialAssignments = [
  { name: "Deepanshu Sahu", handle: "SBlock", beats: ["Minecraft server guides", "Creator guides", "AI and tech updates"], articleIds: ["G-MC-01", "G-MC-02", "G-CR-01", "G-CR-02", "G-ES-01", "G-ES-02"] },
  { name: "Priyanshu Sahu", handle: "BEASTwyy", beats: ["Esports news: Valorant, Counter-Strike, BGMI and PUBG Mobile"], articleIds: ["N-ES-BMSD-2026"] },
  { name: "Rupesh Anuskward", handle: "Rupesh Plays", beats: ["Updates for existing games, including Valorant"], articleIds: [] },
  { name: "Piyush Raj", handle: "Darkyy", beats: ["New games and horror games"], articleIds: [] },
];
export function assignedContributors(id: string) {
  return editorialAssignments.filter(person => person.articleIds.includes(id)).map(person => ({ name: person.name + " (" + person.handle + ")", role: "assigned contributor", profile: null }));
}
