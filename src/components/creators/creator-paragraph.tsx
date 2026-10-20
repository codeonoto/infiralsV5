const marks = [{ text: "live streams", color: "yellow", kind: "underline" }, { text: "community", color: "green", kind: "highlight" }, { text: "Minecraft", color: "green", kind: "underline" }, { text: "Roblox", color: "yellow", kind: "underline" }, { text: "challenges", color: "yellow", kind: "highlight" }, { text: "Valorant", color: "yellow", kind: "underline" }, { text: "highlights", color: "green", kind: "highlight" }, { text: "walkthroughs", color: "green", kind: "highlight" }, { text: "collaborations", color: "yellow", kind: "highlight" }] as const;
const pattern = new RegExp(`\\b(${marks.map(mark => mark.text).join("|")})\\b`, "gi");
export function CreatorParagraph({ children }: { children: string }) {
  return <>{children.split(pattern).map((part,index) => {
    if (index % 2 === 0 || index > 3) return part;
    const mark = marks.find(mark => mark.text.toLowerCase() === part.toLowerCase());
    return mark ? <span key={index} className="marker-keyword" data-marker-color={mark.color} data-marker-kind={mark.kind}>{part}</span> : part;
  })}</>;
}
