import { ArticleText } from "@/components/content/article-text";
import type { BlogParagraph as Paragraph } from "@/content/blog";

const phrases = ["shared experience", "time and skills", "community", "learning", "shared worlds", "fair opportunity", "opportunities", "teamwork", "stopping point", "a good break", "supervised learning"];
const pattern = new RegExp(`\\b(${phrases.sort((a,b) => b.length-a.length).join("|")})\\b`, "gi");

export function BlogParagraph({ paragraph }: { paragraph: Paragraph }) {
  const parts = paragraph.text.split(pattern);
  return <p>{parts.map((part,index) => index === 1 ? <span key={index} className="marker-keyword" data-marker-color="green" data-marker-kind="underline">{part}</span> : index === 3 ? <span key={index} className="marker-keyword" data-marker-color="yellow" data-marker-kind="highlight">{part}</span> : <ArticleText key={index} text={part}/>)}{paragraph.citations?.map(index => <sup key={index}><a href={`#source-${index}`} aria-label={`Source ${index}`}>[{index}]</a></sup>)}</p>;
}
