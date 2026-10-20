import "server-only";

// Official KRAFTON identity references; provenance is kept in the delivery ledger.
// These assets are served exclusively through the development/loopback guard.
export const teamLogos = [
  { id: "soul", name: "SOUL", aliases: ["SOUL", "Team SouL", "iQOO SOUL"] },
  { id: "gdr", name: "Gladiators Esports", aliases: ["Gladiators Esports", "Gladiators", "GDR"] },
  { id: "8bit", name: "iQOO 8BIT", aliases: ["iQOO 8BIT", "8BIT"] },
  { id: "k9", name: "K9 Esports", aliases: ["K9 Esports", "K9"] },
  { id: "bleg", name: "Blitz Epigrotive Gaming", aliases: ["Blitz Epigrotive Gaming", "BLEG"] },
  { id: "or", name: "Outrage Esports", aliases: ["Outrage Esports", "OR"] },
  { id: "v1ba", name: "Version1 × Blue Army", aliases: ["Version1 × Blue Army", "V1BA"] },
  { id: "welt", name: "WELT Esports", aliases: ["WELT Esports", "WELT"] },
  { id: "ninz", name: "Meta Ninza", aliases: ["Meta Ninza", "NINZ"] },
  { id: "tag", name: "Team Apex Gaming", aliases: ["Team Apex Gaming", "TAG"] },
  { id: "rntx", name: "iQOO Revenant Xspark", aliases: ["iQOO Revenant Xspark", "RNTX"] },
  { id: "myth", name: "MYTH Official", aliases: ["MYTH Official", "MYTH"] },
  { id: "wf", name: "Wyld Fangs", aliases: ["Wyld Fangs", "WF"] },
  { id: "nbe", name: "Nebula Esports", aliases: ["Nebula Esports", "NBE"] },
  { id: "godl", name: "Godlike Esports", aliases: ["Godlike Esports", "GODL"] },
  { id: "gens", name: "Genesis Esports", aliases: ["Genesis Esports", "GENS"] },
];
export const findTeam = (name: string) => teamLogos.find(team => team.aliases.includes(name));
export const teamAliases = teamLogos.flatMap(team => team.aliases).sort((a, b) => b.length - a.length);
