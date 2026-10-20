// Selected phrases only: keep the copy readable rather than marking every noun.
const phrases = [
  {text:"people together", color:"yellow", kind:"highlight"},
  {text:"creative idea", color:"green", kind:"underline"},
  {text:"showing up", color:"yellow", kind:"underline"},
  {text:"your craft", color:"green", kind:"highlight"},
  {text:"community", color:"green", kind:"underline"},
  {text:"creativity", color:"yellow", kind:"highlight"},
  {text:"collaborators", color:"red", kind:"underline"},
  {text:"build worlds", color:"green", kind:"highlight"},
  {text:"tell stories", color:"red", kind:"underline"},
  {text:"Play together", color:"yellow", kind:"highlight"},
  {text:"Creative ambition", color:"yellow", kind:"underline"},
  {text:"creators", color:"yellow", kind:"underline"},
  {text:"Minecraft", color:"green", kind:"underline"},
  {text:"learning", color:"green", kind:"highlight"},
  {text:"hands-on work", color:"yellow", kind:"underline"},
  {text:"portfolio", color:"green", kind:"highlight"},
  {text:"creative challenges", color:"red", kind:"underline"},
  {text:"shared experience", color:"green", kind:"highlight"},
  {text:"survival", color:"green", kind:"underline"},
  {text:"PvP arena", color:"red", kind:"highlight"},
  {text:"dedicated plot", color:"yellow", kind:"highlight"},
  {text:"lifesteal", color:"red", kind:"underline"},
  {text:"your passion", color:"yellow", kind:"highlight"},
  {text:"shared ambition", color:"green", kind:"underline"},
] as const;
const pattern = new RegExp(`\\b(${phrases.map(item => item.text).sort((a,b) => b.length-a.length).join("|")})\\b`, "gi");

export function KeywordText({children}: {children: string}) {
  return <>{children.split(pattern).map((part,index) => {
    if (index % 2 === 0 || index > 3) return part;
    const phrase = phrases.find(item => item.text.toLowerCase() === part.toLowerCase());
    if (!phrase) return part;
    return <span key={index} className="marker-keyword" data-marker-color={phrase.color} data-marker-kind={phrase.kind}>{part}</span>;
  })}</>;
}
