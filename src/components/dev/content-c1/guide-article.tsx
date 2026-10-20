import Link from "next/link";
import Image from "next/image";
import { Nunito_Sans } from "next/font/google";
import { ArrowRightIcon, ArrowUpIcon, BookOpenIcon, CubeIcon, CheckCircleIcon, CaretRightIcon, SpinnerGapIcon } from "@phosphor-icons/react/dist/ssr";
import s from "./content-prototype.module.css";
import g from "./guide-article.module.css";
import { GuideThemeBackdrop } from "./guide-theme-backdrop";
import { GuideContents } from "./guide-contents";

const nunito = Nunito_Sans({ subsets: ["latin"], variable: "--font-guide", display: "swap" });
const root = "/dev/content-c1";
const art = root + "/artwork";
const titles = ["Set up your first Java SMP server", "Install and troubleshoot Paper plugins safely"];
const sections = ["Choose your edition and hosting path", "Check requirements and versions", "Download into a dedicated folder", "First start and the EULA", "Properties, whitelist and operators", "Join locally, then consider remote access", "Save, stop, back up and restore", "Troubleshoot startup and joining", "Next guide and community help"];
const contents = [
  ...sections.map((title, index) => ({ id: `step-${index + 1}`, title })),
  { id: "sources", title: "Sources & evidence" },
  { id: "corrections", title: "Corrections & review" },
  { id: "related", title: "Related reading" },
  { id: "button-preview", title: "Button styles · preview" },
];
const notes = [
  "This outline separates Java from Bedrock and local hosting from managed hosting. The owner still needs to confirm the setup. Crossplay is outside this guide; compatibility has not been established.",
  "Before writing the instructions, check a compatible set of Java, server and client versions against official documentation. Hardware and memory advice must name the setup it applies to; capacity will depend on that setup.",
  "The guide will use an official download and record where it came from. Server files belong in a separate disposable folder. Exact filenames and release links still need checking.",
  "The walkthrough will cover the first launch and link to the current EULA for the reader to review before continuing. This prototype does not include an approved launch command.",
  "The guide will explain basic server properties, restricted joining and what operator access allows. A redacted configuration and a test that blocks an unlisted player are still needed.",
  "First, demonstrate a local join with matching versions. A startup log does not prove that a player can connect. Remote access needs a separate trusted hosting path; no ports or provider settings have been changed.",
  "The planned sequence is to save and stop the server safely, make a backup while it is stopped, then restore into a disposable copy. Check the restored world before calling the backup usable.",
  "Group startup, joining and version failures by symptom, logs and recovery steps. The table lists the research still needed. None of these diagnoses has been tested.",
  "The plugin guide is the planned next read. Community help should ask for relevant versions and redacted logs. Check the invite and support context before publishing a community link.",
];


function ButtonPreview() {
  return <section id="button-preview" className={g.buttonPreview} aria-labelledby="button-preview-title">
    <span className={s.eyebrow}>Development-only · UI samples</span>
    <h2 id="button-preview-title">Buttons & links</h2>
    <p>Try the working links in this local preview. Disabled and loading buttons are samples.</p>
    <div className={g.buttonGrid}>
      <div><span>Primary</span><a className={g.control} data-variant="primary" href="#step-1">Start reading <span className={g.controlIcon} aria-hidden="true"><ArrowRightIcon size={18} /></span></a></div>
      <div><span>Secondary · soft</span><Link className={g.control} data-variant="secondary" href={root + "/minecraft"}>Browse Minecraft</Link></div>
      <div><span>Outline</span><a className={g.control} data-variant="outline" href="#sources">View sources <span className={g.controlIcon} aria-hidden="true"><BookOpenIcon size={18} /></span></a></div>
      <div><span>Text · underline</span><a className={g.control} data-variant="text" href="#corrections">Corrections & review <ArrowRightIcon size={18} aria-hidden="true" /></a></div>
      <div><span>Disabled</span><button className={g.control} data-variant="primary" type="button" disabled>Next guide unavailable</button></div>
      <div><span>Loading · sample</span><button className={g.control} data-variant="secondary" type="button" disabled><SpinnerGapIcon size={18} aria-hidden="true" /> Loading sample</button></div>
      <div><span>Icon only</span><a className={g.control} data-variant="icon" href="#step-1" aria-label="Back to the first step"><ArrowUpIcon size={20} aria-hidden="true" /></a></div>
    </div>
  </section>;
}

function ContinueLearning() {
  return <aside className={g.next} aria-label="Continue learning">
    <div className={g.nextCard}><span>Next planned guide</span><h2>Keep building</h2><h3>Install and troubleshoot Paper plugins safely</h3><p>The next planned guide covers plugin compatibility, dependencies, testing and rollback. The article is not written yet.</p><Link href={root + "/minecraft"}>View Minecraft briefs <ArrowRightIcon size={17} aria-hidden="true" /></Link></div>
    <nav className={g.series} aria-label="Proposed Minecraft learning path"><h2>Build a Minecraft server</h2><p>Series plan · chapters are not published</p><ol>
      <li><strong>Start here: series overview</strong><small>Hosting paths and your learning sequence · planned</small></li>
      <li><strong>1. Hosting and domain setup</strong><small>Hosting choice, access and DNS · planned</small></li>
      <li data-current="true"><strong>2. Your first server</strong><small>Current C1 outline preview</small></li>
      <li><strong>3. Plugins and permissions</strong><small>Installation and rollback · planned</small><details><summary>Individual plugin guides</summary><ul><li>WorldEdit · planned</li><li>WorldGuard · planned</li><li>LuckPerms · planned</li><li>AuthMe · conditional, planned</li></ul></details></li>
      <li><strong>4. Advanced setup</strong><small>Staging, diagnosis and crossplay where applicable · planned</small></li>
      <li><strong>5. Launch and maintenance</strong><small>Restore checks and recovery · planned</small></li>
    </ol></nav><Image className={g.railArt} src={art + "/trail"} width={1100} height={367} alt="" unoptimized />
  </aside>;
}

export function GuideArticle() {
  return <div className={g.guide + " " + nunito.variable}>
    <div className={g.hero}>
      <picture><source media="(max-width:600px)" srcSet={art + "/hero-mobile"} /><Image src={art + "/hero-desktop"} width={1920} height={720} alt="An original illustrated block-built world with a riverside pavilion, a server workshop and two builders making a path." unoptimized loading="eager" fetchPriority="high" /></picture>
    </div>
    <div className={g.articleWorld}>
    <GuideThemeBackdrop />
    <div className={g.reading}>
      <header className={g.header}>
        <nav className={g.breadcrumb} aria-label="Breadcrumb"><Link href={root + "/guides"}>Guides</Link><CaretRightIcon aria-hidden="true" /><Link href={root + "/minecraft"}>Minecraft</Link><CaretRightIcon aria-hidden="true" /><span>Build a Minecraft server</span></nav>
        <span className={g.chapter}>First server · Chapter outline preview</span>
        <h1>Set up your first Java SMP server</h1>
        <p className={g.lead}>Plan your first Java SMP server, from choosing a hosting path to joining a world and checking its backups. This is an outline preview.</p>
        <dl className={g.meta}><div><dt>Byline</dt><dd>Contributor TBD</dd></div><div><dt>Published / updated</dt><dd>Not published / not applicable</dd></div><div><dt>Testing</dt><dd>Not performed</dd></div></dl>
      </header>
      <GuideContents entries={contents} />
      <article className={s.prose + " " + g.body}><div className={s.disclosure}><CheckCircleIcon size={24} aria-hidden="true" /><div><strong>Testing disclosure · pending</strong><p>No server, client join, whitelist or backup restore was tested. Versions, tester, environment and test date are TBD. Do not follow this prototype as instructions.</p></div></div><div className={g.overview}><h2>Where this guide fits</h2><p>This outline covers the first-server workflow. Hosting, domains, plugins and advanced setup have separate planned guides in the learning path. Use the contents to browse this chapter.</p><Image src={art + "/trail"} width={1100} height={367} alt="" unoptimized /></div>{sections.map((title, i) => <section id={`step-${i + 1}`} key={title}><span className={s.eyebrow}>Step {String(i + 1).padStart(2, "0")} · Planned content</span><h2>{title}</h2><p>{notes[i]}</p>{i === 1 && <div className={s.tableWrap} tabIndex={0} role="region" aria-label="Planned version matrix, horizontally scrollable"><table><caption>Compatibility matrix · values awaiting research</caption><thead><tr><th>Component</th><th>Version</th><th>Required evidence</th></tr></thead><tbody>{["Java runtime", "Paper server", "Minecraft Java client"].map(v => <tr key={v}><th scope="row">{v}</th><td>TBD</td><td>Official compatibility source and actual test environment</td></tr>)}</tbody></table></div>}{i === 3 && <><p className={s.caption}>Non-executable layout sample · launch syntax and versions are intentionally pending.</p><pre tabIndex={0} aria-label="Code layout sample"><code>{"# DEVELOPMENT EXAMPLE — NOT A VERIFIED COMMAND\n# runtime: TBD | server artifact: TBD | memory: TBD\n# launch command withheld until compatibility is verified\n# long-line overflow sample: dedicated-server-directory/backup-evidence/disposable-restore/verification-notes"}</code></pre></>}{[4, 6].includes(i) && <figure className={s.evidence}><div><CubeIcon size={40} aria-hidden="true" /><span>Evidence screenshot pending</span></div><figcaption>{i === 4 ? "Planned: redacted whitelist/configuration and actual client join. No screenshot captured." : "Planned: startup log, safe stop and restored world. No restore result available."} OS, versions, capture date and rights record: TBD.</figcaption></figure>}{i === 7 && <div className={s.tableWrap} tabIndex={0} role="region" aria-label="Troubleshooting research checklist"><table><caption>Planned troubleshooting coverage · untested</caption><thead><tr><th>Symptom</th><th>Evidence to collect</th><th>Resolution status</th></tr></thead><tbody>{["Server does not start", "Client cannot join", "Version mismatch"].map(v => <tr key={v}><th scope="row">{v}</th><td>Exact versions and redacted error log</td><td>Awaiting reproduction and official source check</td></tr>)}</tbody></table></div>}</section>)}<section id="sources"><h2>Sources & evidence</h2><p>These are the C0 research starting points. C1 has not checked their instructional claims. Exact documents, versions and access dates are still needed.</p><ul><li><a href="https://www.minecraft.net/en-us/download/server">Minecraft server download and linked EULA</a></li><li><a href="https://docs.papermc.io/">Paper documentation</a></li></ul><p>Evidence needed: runtime/server/client versions, launch log, actual join, whitelist check, stop/restart and disposable restore. Remote access is a separate untested branch.</p></section><section id="corrections"><h2>Corrections & review</h2><p>This outline is unpublished and has no correction history. After publication, a material correction will record what changed, when, why and the source. Owner editorial approval is still pending.</p></section><section id="related"><h2>Related reading</h2><div className={s.related}><BookOpenIcon size={28} aria-hidden="true" /><div><h3>{titles[1]}</h3><p>Planned next guide · unavailable as an article.</p><Link href={`${root}/minecraft`}>Back to Minecraft preview <ArrowRightIcon aria-hidden="true" size={18} /></Link></div></div><p>Community destination pending relevance and invite checks; no support service is promised.</p></section><ButtonPreview /></article>
      <ContinueLearning />
    </div>
    </div>
  </div>;
}
