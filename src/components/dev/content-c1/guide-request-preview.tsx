"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRightIcon, CubeIcon, DotsThreeIcon, EnvelopeSimpleIcon, LightbulbIcon, MicrophoneIcon, PaperPlaneTiltIcon, TrophyIcon } from "@phosphor-icons/react";
import { renderGuideRequestEmail } from "./guide-request-email";
import h from "./guides-home.module.css";

export function GuideRequestPreview() {
  const [topic, setTopic] = useState("Minecraft");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const email = renderGuideRequestEmail({
    name: "[Member name]",
    email: "[Account email]",
    topic,
    title: title.trim() || "[Requested guide title]",
    description: description.trim() || "[The member's description will appear here.]",
  });

  return <section className={h.approach} aria-labelledby="guide-request-title"><div className={`${h.sectionInner} ${h.requestLayout}`}>
    <div className={h.requestIntro}>
      <div><span className={h.eyebrow}><LightbulbIcon size={17} aria-hidden="true" />Request a guide</span>
      <h2 id="guide-request-title">What would you like us to cover?</h2></div>
      <div className={h.requestContext}><p>Tell us what you are trying to do and where you got stuck. A specific question helps us plan a useful guide.</p><div className={h.requestInbox}><span><EnvelopeSimpleIcon size={22} weight="duotone" aria-hidden="true" /></span><div><strong>ideas@infirals.in</strong><small>Proposed suggestions inbox</small></div></div></div>
    </div>
    <div className={h.requestCard}>
      <div className={h.requestCardHeading}><h3>Suggest a topic</h3><span>Members only</span></div>
      <form onSubmit={event => event.preventDefault()}>
        <div className={h.requestColumns}>
        <div className={h.requestIdentity}>
          <div className={h.requestField}><label htmlFor="request-email">Your email</label><input id="request-email" type="email" placeholder="From your signed-in account" disabled readOnly aria-describedby="request-account-note" /><small id="request-account-note">Filled from your account after sign-in.</small></div>
          <div className={h.requestTopics} role="group" aria-labelledby="request-topic-label"><span id="request-topic-label">Topic</span><div>{[{ value: "Minecraft", label: "Minecraft", Icon: CubeIcon }, { value: "Creator", label: "Creator", Icon: MicrophoneIcon }, { value: "Esports", label: "Esports", Icon: TrophyIcon }, { value: "Other", label: "Something else", Icon: DotsThreeIcon }].map(({ value, label, Icon }) => <button type="button" key={value} aria-pressed={topic === value} onClick={() => setTopic(value)}><Icon size={18} aria-hidden="true" />{label}</button>)}</div></div>


        </div>
        <div className={h.requestMessage}>
        <div className={h.requestField}><label htmlFor="request-title">What guide do you need?</label><input id="request-title" value={title} onChange={event => setTitle(event.target.value)} maxLength={140} placeholder="For example: setting up Minecraft permissions" /></div>
        <div className={h.requestField}><label htmlFor="request-description">What do you need help with?</label><textarea id="request-description" value={description} onChange={event => setDescription(event.target.value)} maxLength={2000} rows={3} placeholder="Include what you have tried, where you got stuck and the game or tool you use." /><small>{description.length} / 2000 characters</small></div>
        </div></div>
        <div className={h.requestActions}><Link href="/auth" className={h.outline}>Sign in to request <span><ArrowUpRightIcon size={17} aria-hidden="true" /></span></Link><button className={h.primary} type="button" disabled>Send request <span><PaperPlaneTiltIcon size={17} aria-hidden="true" /></span></button></div>
<p className={h.requestPrivacy}>Your request will include your member name and profile link. Your account email will stay private to the team.</p>
        <p className={h.requestDevelopment}>C1 design preview. You can try the fields; sending is not connected.</p>
      </form>
      <details className={h.emailPreview}><summary>Preview the team&apos;s email</summary><iframe title="Guide request email design preview" srcDoc={email} sandbox="" referrerPolicy="no-referrer" /></details>
    </div>
  </div></section>;
}
