"use client";
import { KeywordText } from "./keyword-text";
import { setRadialFillOrigin } from "./radial-fill";
import { RegisterButton } from "./register-button";
import { Icon } from "./icon";
import Link from "next/link";
import { useNavbarAccount } from "./accounts/use-navbar-account";

export function ClosingCards({ secondary = { title: ["ABOUT", "US"], href: "/about", body: "Meet the team, read how INFIRALS began and see what we are planning." } }: { secondary?: { title: string[]; href: string; body: string } }) {
  const enter = setRadialFillOrigin;
  const account = useNavbarAccount();
  const title = account ? <>EDIT<br/>PROFILE</> : <>REGISTER<br/>NOW</>;
  const body = account ? "Update your avatar, bio and the details on your INFIRALS profile." : "Find out about registration and stay connected with the INFIRALS community.";
  const secondaryTitle = secondary.title.map((line, index) => <span key={line}>{index > 0 && <br/>}{line}</span>);
  return <section className="home-closing liquid-closing" data-nav-tone="white" id="register">
    <article onPointerEnter={enter}><h2>{title}</h2>{account ? <Link href="/account/profile/edit" className="closing-arrow" aria-label="Edit your profile"><span className="closing-arrow-loop"><Icon name="arrow" size={27}/><Icon name="arrow" size={27}/></span></Link> : <RegisterButton className="closing-arrow" iconOnly/>}<p><KeywordText>{body}</KeywordText></p><div className="closing-fill-copy" aria-hidden="true"><h2>{title}</h2><p>{body}</p></div></article>
    <a href={secondary.href} onPointerEnter={enter}><h2>{secondaryTitle}</h2><span className="closing-arrow"><span className="closing-arrow-loop"><Icon name="arrow" size={27}/><Icon name="arrow" size={27}/></span></span><p><KeywordText>{secondary.body}</KeywordText></p><div className="closing-fill-copy" aria-hidden="true"><h2>{secondaryTitle}</h2><p>{secondary.body}</p></div></a>
  </section>;
}
