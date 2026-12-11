import Link from "next/link";
import Image from "next/image";
import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr";
import { FounderBio } from "./founder-bio";
import { IDCardLanyard } from "@/components/ui/id-card-lanyard";
import { founderBiographies } from "@/content/founder-biographies";
import { founder, founderProfileId, teamMembers } from "@/content/team";
import styles from "./company.module.css";


export function TeamCards() {
  return <div className={styles.teamLayout}>
    <h4 className={styles.teamGroupHeading}>FOUNDERS</h4>
    <div className={styles.founderPanels}>{teamMembers.slice(0,2).map((person,index) => <article id={person === founder ? founderProfileId : undefined} className={styles.founderPanel} data-reverse={index === 1} key={person.name}>
      <div className={styles.founderCopy}>
        <span className={styles.label}>{person.role}</span><h5>{person.realName}</h5>
        <span className={styles.teamAlias}>{person.alias} · {person.address}</span>
        <FounderBio name={person.name} biography={founderBiographies[person.name as keyof typeof founderBiographies]}/>
        {person.name === "Sblock" ? <span className={styles.founderSignature} data-signature-reveal><Image src="/assets/team/sblock-signature.png" width={148} height={146} alt="Deepanshu Sahu’s supplied signature"/></span> : null}
      </div>
      <IDCardLanyard member={person} anchorSide={index === 1 ? "left" : "right"}/>
    </article>)}</div>
    <h4 className={styles.teamGroupHeading}>MANAGERS</h4>
    <div className={styles.managerPanels}>{teamMembers.slice(2).map(person => <article className={styles.managerPanel} key={person.name}>
      <IDCardLanyard member={person} anchorSide="center"/>
      <div className={styles.managerCopy}><span className={styles.label}>{person.role}</span><h5>{person.realName}</h5><p>{person.description}</p></div>
    </article>)}</div>
  </div>;
}

export function TeamCareers() {
  return <div className={styles.teamCareers}><h4>COME WORK<br/>WITH THE TEAM.</h4><p>Explore roles in esports, events, social media, and editing. Visit Careers for responsibilities and application details.</p><Link href="/careers"><span>Visit Careers</span><ArrowUpRightIcon size={24} aria-hidden="true"/></Link></div>;
}
