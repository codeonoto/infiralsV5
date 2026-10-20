import Image from "next/image";
import { StorefrontIcon, HouseLineIcon, RoadHorizonIcon, CastleTurretIcon, PlantIcon, BridgeIcon, FlagIcon, AirplaneTiltIcon, BuildingsIcon, TreeIcon, SparkleIcon } from "@phosphor-icons/react/dist/ssr";
import { PlayerCredit } from "./player-credit";
import { ResultLineChart } from "./result-line-chart";
import { arenas, buildResults, cityScenes, citySectors, judgingCategories, osakaScenes, spiralsBuilds } from "@/content/spirals-archive";
import "./archive-refinements.css";

const categoryIcons = [FlagIcon, AirplaneTiltIcon, BuildingsIcon, TreeIcon, SparkleIcon];

function Scene({ image, alt }: { image: string; alt: string }) {
  return <div className="realms-image-frame"><Image src={image} alt={alt} width={1254} height={1254} sizes="(max-width:767px) 100vw, 33vw" /></div>;
}

function KingdomPoints({ items }: { items: { title: string; text: string; icon: typeof StorefrontIcon }[] }) {
  return <dl className="kingdom-points">{items.map(({ title, text, icon: Icon }) => <div key={title}><dt><Icon size={25} aria-hidden="true" /><span>{title}</span></dt><dd>{text}</dd></div>)}</dl>;
}

export function SpiralsArchive() {
  return <div className="spirals-expanded blueprint-archive archive-refined">
    <section id="spirals-builds" className="blueprint-build-spread" data-realms-reveal>
      <div className="blueprint-build-main"><div className="archive-heading"><h2>ONE BLOCK.<br />BIG IDEAS.</h2><p>Explore nine player builds and meet their builders.</p></div><div className="build-bento">{spiralsBuilds.map((build, index) => <article key={build.name} className={`bento-build bento-build-${index + 1}`}><Scene image={build.image} alt={`Print illustration of ${build.name}`} /><div className="bento-build-caption"><span className="build-number">0{index + 1} / {build.category}</span><h3>{build.name}</h3><span className="build-credit-label">Built by</span> <PlayerCredit name={build.builder} />{index !== 0 && <p>{build.text}</p>}</div></article>)}</div></div>
    </section>
    <section id="spirals-pvp" className="blueprint-arenas" aria-label="Spirals combat arenas" data-realms-reveal>{arenas.map(arena => <article key={arena.name}><Scene image={arena.image} alt={`Print illustration of ${arena.name}`} /><h3>{arena.name}</h3><p>{arena.text}</p><span className="archive-byline">{arena.style}</span></article>)}</section>
    <section id="spirals-world" className="kingdom-blueprint blocktown-blueprint" aria-labelledby="blocktown-title" data-realms-reveal>
      <div className="kingdom-title"><h2 id="blocktown-title">BLOCKTOWN</h2><PlayerCredit name="SBlockGamerYT_" /></div>
      <div className="kingdom-photo-stack">{[cityScenes[0], cityScenes[2], cityScenes[1]].map((scene, index) => <figure key={scene.name}><Scene image={scene.image} alt={scene.alt} /><figcaption><span aria-hidden="true" />0{index + 1} <i aria-hidden="true">/</i> {scene.name}</figcaption></figure>)}</div>
      <div className="kingdom-newspaper">
        <KingdomPoints items={[
          { title: "A city built together", text: "Founded by SBlockGamerYT_, BlockTown grew into a modern city of homes, shops, schools and roads.", icon: HouseLineIcon },
          { title: "Trading in BlockTown", text: "Villager trades, player shops, ore sales and farming kept the city economy moving.", icon: StorefrontIcon },
          { title: "From gathering to selling", text: "Players traded tools, enchanted gear and blocks through the auction house. Miners could use ore exchanges and shop buybacks to sell what they gathered.", icon: RoadHorizonIcon },
        ]} />
        <KingdomPoints items={citySectors.map((sector, i) => ({ title: `${sector.name} / ${sector.title}`, text: sector.text, icon: [StorefrontIcon, HouseLineIcon, RoadHorizonIcon][i] }))} />
      </div>
    </section>
    <section className="kingdom-blueprint osaka-blueprint" aria-labelledby="osaka-title" data-realms-reveal>
      <div className="kingdom-title"><h2 id="osaka-title">OSAKA</h2><div className="kingdom-builders">{["ALPHA", "NotSofaygo", "JKD"].map(name => <PlayerCredit key={name} name={name} />)}</div></div>
      <div className="kingdom-photo-stack">{osakaScenes.map((scene, index) => <figure key={scene.name}><Scene image={scene.image} alt={scene.alt} /><figcaption><span aria-hidden="true" />0{index + 1} <i aria-hidden="true">/</i> {scene.name}</figcaption></figure>)}</div>
      <div className="kingdom-newspaper">
        <KingdomPoints items={[
          { title: "The people behind Osaka", text: "Founded by ALPHA and built with NotSofaygo and JKD, Osaka brought a Japanese-inspired kingdom to Spirals.", icon: HouseLineIcon },
          { title: "Roofs and stone paths", text: "Layered roofs, stone paths and timber buildings connected the castle, village and temple districts.", icon: CastleTurretIcon },
          { title: "Built by its residents", text: "The players who lived here built its landmark walls and village streets, one block at a time.", icon: PlantIcon },
        ]} />
        <KingdomPoints items={[
          { title: "Castles & temples", text: "Fortified walls, shrines and layered temple roofs framed the kingdom along its stone paths.", icon: CastleTurretIcon },
          { title: "Fields & village life", text: "Farmlands and timber houses filled the space between the landmarks.", icon: PlantIcon },
          { title: "Waterways & bridges", text: "Bridges crossed the waterways, joining the players’ neighbourhoods and districts.", icon: BridgeIcon },
        ]} />
      </div>
    </section>
    <section id="spirals-results" className="blueprint-results" aria-labelledby="results-title" data-realms-reveal>
      <div className="archive-heading"><h2 id="results-title">THE RESULTS<br />ARE IN.</h2><p>Republic Day build competition</p></div>
      <div className="result-grid">{buildResults.map((result, index) => <article key={result.rank}><span className="result-rank">0{result.rank}</span><span className="realms-stamp">{result.place}</span><h3>{result.title}</h3><div className="result-team">{result.team.split(" + ").map(name => <PlayerCredit key={name} name={name} />)}</div><Scene image={`/assets/realms/expanded/${["bharat-mata", "shivji", "clyxl-result"][index]}.webp`} alt={`Print interpretation of ${result.title}`} /><p>{result.text}</p><dl><div><dt>Judges’ score</dt><dd>{result.score}/25</dd></div><div><dt>Community voting</dt><dd>{result.votePercentage === null ? "N/A" : `${result.votePercentage}%`}</dd></div><div><dt>Build time</dt><dd>{result.duration}</dd></div></dl><dl className="result-category-boxes" aria-label="Category scores">{judgingCategories.map((category, i) => { const Icon = categoryIcons[i]; return <div key={category}><dt><Icon size={22} aria-hidden="true" /><span>{category}</span></dt><dd>{result.scores[i]}<small>/5</small></dd></div>; })}</dl></article>)}</div>
      <ResultLineChart />
    </section>
  </div>;
}
