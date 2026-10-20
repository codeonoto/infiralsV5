"use client";
import { KeywordText } from "./keyword-text";
import { setRadialFillOrigin } from "./radial-fill";
import { RegisterButton } from "./register-button";
import { Icon } from "./icon";

export function ClosingCards({ secondary = { title: ["ABOUT", "US"], href: "/about", body: "Meet our team and learn how INFIRALS began, what guides us, and what we are planning." } }: { secondary?: { title: string[]; href: string; body: string } }) {
  const enter = setRadialFillOrigin;
  return <section className="home-closing liquid-closing" data-nav-tone="white" id="register">
    <article onPointerEnter={enter}><h2>REGISTER<br/>NOW</h2><RegisterButton className="closing-arrow" iconOnly/><p><KeywordText>Find out about planned registration and how to stay connected with the INFIRALS community.</KeywordText></p></article>
    <a href={secondary.href} onPointerEnter={enter}><h2>{secondary.title.map((line, index) => <span key={line}>{index > 0 && <br/>}{line}</span>)}</h2><span className="closing-arrow"><span className="closing-arrow-loop"><Icon name="arrow" size={27}/><Icon name="arrow" size={27}/></span></span><p><KeywordText>{secondary.body}</KeywordText></p></a>
  </section>;
}
