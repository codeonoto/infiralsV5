"use client";
import { KeywordText } from "./keyword-text";
import { type PointerEvent } from "react";
import { RegisterButton } from "./register-button";
import { Icon } from "./icon";

export function ClosingCards() {
  const enter = (event:PointerEvent<HTMLElement>) => {
    const card = event.currentTarget;
    const bounds = card.getBoundingClientRect();
    const x = event.clientX-bounds.left, y=event.clientY-bounds.top;
    const radius = Math.hypot(Math.max(x,bounds.width-x),Math.max(y,bounds.height-y));
    card.style.setProperty("--fill-x",`${x}px`);
    card.style.setProperty("--fill-y",`${y}px`);
    card.style.setProperty("--fill-radius",`${radius+2}px`);
  };
  return <section className="home-closing liquid-closing" data-nav-tone="white" id="register">
    <article onPointerEnter={enter}><h2>REGISTER<br/>NOW</h2><RegisterButton className="closing-arrow" iconOnly/><p><KeywordText>Bring your passion into the community. Find out how to join INFIRALS and stay close to what comes next.</KeywordText></p></article>
    <a href="#vision" onPointerEnter={enter}><h2>ABOUT<br/>US</h2><span className="closing-arrow"><span className="closing-arrow-loop"><Icon name="arrow" size={27}/><Icon name="arrow" size={27}/></span></span><p><KeywordText>Discover the people, purpose, and shared ambition behind the INFIRALS story.</KeywordText></p></a>
  </section>;
}
