import Image from "next/image";
import { PlaylistSquareArrow } from "./playlist-square-arrow";
import { ArrowUpRightIcon, PlayCircleIcon } from "@phosphor-icons/react/dist/ssr";
import { spiralsLaunch, spiralsPlaylistId, spiralsPlaylistUrl, spiralsTopStreams } from "@/content/realms-videos";
import { SpiralsLaunchPlayer } from "./spirals-launch-player";
import "./spirals-videos.css";

function streamDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}
const streamArtwork = ["highway-lights", "sugarcane", "driving", "highway-ocean"];

export function SpiralsVideos() {
  return <section className="spirals-videos" aria-labelledby="spirals-watch-title" data-realms-reveal>
    <div className="spirals-video-intro">
    <p className="realms-small-label"><PlayCircleIcon size={18} aria-hidden="true" /> THE STREAM ARCHIVE</p>
    <h3 id="spirals-watch-title">WATCH SPIRALS<br />COME TO LIFE.</h3>
    <p>First blocks, <span data-realms-mark="highlight">big builds</span> and the people behind them. Watch the story unfold with SBlockGamer.</p>
    <div className="spirals-first-stream-card" data-stream-card><SpiralsLaunchPlayer />
    <a className="spirals-launch-link" href={`https://www.youtube.com/watch?v=${spiralsLaunch.id}&list=${spiralsPlaylistId}`} target="_blank" rel="noopener noreferrer"><span className="spirals-video-copy"><span className="playlist-title-row"><b>THE FIRST STREAM</b><PlaylistSquareArrow className="spirals-arrow-box" /></span><small>{spiralsLaunch.views.toLocaleString("en-IN")} views · {streamDate(spiralsLaunch.date)}</small></span></a></div>
    </div>
    <div className="spirals-popular-column"><div className="spirals-stream-heading"><h4>THE MOST WATCHED.</h4><span>04 STREAMS</span></div>
    <div className="spirals-stream-list">{spiralsTopStreams.map((stream,index)=><a data-stream-card key={stream.id} href={`https://www.youtube.com/watch?v=${stream.id}&list=${spiralsPlaylistId}`} target="_blank" rel="noopener noreferrer"><Image src={`/assets/realms/streams/${streamArtwork[index]}.webp`} alt={`Print illustration for ${stream.title}`} width={1400} height={788} sizes="(max-width:900px) 45vw, 23vw" unoptimized /><span className="spirals-video-copy"><small>0{index+1} / SPIRALS MC</small><span className="playlist-title-row"><b>{stream.title}</b><PlaylistSquareArrow className="spirals-arrow-box" /></span><span className="spirals-stream-meta">{stream.views.toLocaleString("en-IN")} views · <time dateTime={stream.date}>{streamDate(stream.date)}</time></span></span></a>)}</div>
    <a className="realms-text-link spirals-whole-playlist" href={spiralsPlaylistUrl} target="_blank" rel="noopener noreferrer">Watch the whole playlist <ArrowUpRightIcon size={21} aria-hidden="true" /></a>
    </div>
  </section>;
}
