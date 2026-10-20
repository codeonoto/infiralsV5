"use client";
import {useId,useRef,useState} from "react";
import Image from "next/image";
import collectionLogos from "@/content/profile-collection-logos.json";
import {MagnifyingGlass,Plus,X,ArrowLeft,ArrowUpRight,Check,GameController} from "@phosphor-icons/react";
import {gameCollections} from "@/lib/member-profile/game-discovery.mjs";
import {ProfileGameCategories} from "./profile-game-categories";
import {ProfileGameImage} from "./profile-game-image";
import {GamePublisherLogoIcon} from "@/components/brand-icons";
import {gameSuggestions} from "@/lib/member-profile/game-suggestions.mjs";
import type {LibraryGame} from "./profile-games-model";
import styles from "./profile-game-picker.module.css";
import musicStyles from "./profile-music-editor.module.css";
import awards from "@/content/profile-game-awards.json";
import {Trophy} from "@phosphor-icons/react";

export type GameCatalogTab="games"|"mobile"|"series"|"publishers"|"goty";
type Props={selectedIds?:string[];selectionLimit?:number;catalogTab:GameCatalogTab;onTab:(tab:GameCatalogTab)=>void;query:string;onQuery:(query:string)=>void;collection:string;onCollection:(collection:string)=>void;games:LibraryGame[];status:string;onPick:(game:LibraryGame)=>void;isAdded:(game:LibraryGame)=>boolean;hasMore:boolean;onMore:()=>void};
export function ProfileGamePicker({catalogTab,onTab:setCatalogTab,query,onQuery,collection,onCollection,games,status,onPick,isAdded,hasMore,onMore,selectedIds=[],selectionLimit=10}:Props) {
  const current=gameCollections.find(item=>item.id===collection);
  const discovery=!query.trim()&&!current;
  const loading=status.startsWith('Searching');
  const suggestionId=useId();
  const searchRef=useRef<HTMLDivElement>(null);
  const [focused,setFocused]=useState(false);
  const [highlighted,setHighlighted]=useState(-1);
  const tabId=useId();
  const tabs:GameCatalogTab[]=['games','mobile','series','publishers','goty'];
  const suggestions=gameSuggestions(query,games,collection);
  const expanded=focused&&suggestions.length>0;
  const active=Math.min(highlighted,suggestions.length-1);
  function choose(name:string){onQuery(name);setFocused(false);setHighlighted(-1);}
  return <div className={styles.picker}>
    <div className={`${musicStyles.providerTabs} ${styles.catalogTabs}`} role="tablist" aria-label="Game catalog">{tabs.map((tab,index)=><button key={tab} id={`${tabId}-${tab}`} type="button" role="tab" aria-selected={catalogTab===tab} aria-controls={`${tabId}-panel`} tabIndex={catalogTab===tab?0:-1} onClick={()=>{setCatalogTab(tab);setFocused(false);onCollection(tab==='mobile'?'mobile':'all');}} onKeyDown={event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+(event.key==='ArrowRight'?1:tabs.length-1))%tabs.length;setCatalogTab(tabs[next]);onCollection(tabs[next]==='mobile'?'mobile':'all');event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();}}>{tab==='games'?'Games':tab==='mobile'?'Mobile':tab==='series'?'Game series':tab==='goty'?'GOTY':'Publishers'}</button>)}</div>
    <div ref={searchRef} className={styles.searchWrap} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setFocused(false);}}>
      <div className={styles.search}><MagnifyingGlass size={20} aria-hidden="true"/><input autoComplete="off" type="search" role="combobox" aria-autocomplete="list" aria-expanded={expanded} aria-controls={suggestionId} aria-activedescendant={expanded&&active>=0?`${suggestionId}-${active}`:undefined} aria-label="Search games" placeholder={current?`Search ${current.name}`:"Search games or series"} value={query} maxLength={80} onFocus={()=>setFocused(true)} onChange={event=>{setFocused(true);setHighlighted(-1);onQuery(event.target.value);}} onKeyDown={event=>{
        if(event.key==='ArrowDown'&&suggestions.length){event.preventDefault();setFocused(true);setHighlighted(value=>Math.min(value+1,suggestions.length-1));}
        else if(event.key==='ArrowUp'&&expanded){event.preventDefault();setHighlighted(value=>Math.max(0,value-1));}
        else if(event.key==='Enter'&&expanded){event.preventDefault();if(active>=0)choose(suggestions[active].name);else setFocused(false);}
        else if(event.key==='Escape'&&expanded){event.preventDefault();event.stopPropagation();setFocused(false);}
      }}/>{query&&<button type="button" aria-label="Clear game search" onClick={()=>{onQuery("");setHighlighted(-1);searchRef.current?.querySelector('input')?.focus();}}><X size={16} aria-hidden="true"/></button>}</div>
      {expanded&&<div id={suggestionId} role="listbox" aria-label="Game search suggestions" className={styles.suggestions}>{suggestions.map((game,index)=><button key={game.name} id={`${suggestionId}-${index}`} type="button" role="option" aria-selected={active===index} tabIndex={-1} onMouseDown={event=>event.preventDefault()} onPointerMove={()=>setHighlighted(index)} onClick={()=>choose(game.name)}>{game.icon?<ProfileGameImage game={game} size={28} className={styles.suggestionImage}/>:<MagnifyingGlass size={18} aria-hidden="true"/>}<span>{game.name}</span><ArrowUpRight size={15} aria-hidden="true"/></button>)}</div>}
    </div>
    <div className={styles.results} id={`${tabId}-panel`} role="tabpanel" aria-labelledby={`${tabId}-${catalogTab}`} aria-busy={loading}>
      {current&&current.kind!=='mobile'&&<div className={styles.collectionHeading}><button type="button" aria-label="Back to game catalog" onClick={()=>{setFocused(false);onCollection(catalogTab==='mobile'?'mobile':'all');}}><ArrowLeft size={18} aria-hidden="true"/></button><h3>{current.name}</h3></div>}
      {discovery&&catalogTab==='goty'&&<section><div className={styles.sectionHeading}><h3>Game of the Year</h3></div><div className={styles.awardYears}>{awards.map(award=><button key={award.year} type="button" disabled={award.status==='pending'} onClick={()=>onCollection(`goty-${award.year}`)}><Trophy size={24} aria-hidden="true"/><span><strong>{award.year}{award.year<2014?` · ${award.event}`:""}</strong><small>{award.status==='pending'?'Awards on 10 December 2026':award.winner}</small></span>{award.status==='complete'&&<ArrowUpRight size={16} aria-hidden="true"/>}</button>)}</div></section>}
      {discovery&&catalogTab==='series'&&<section><div className={styles.sectionHeading}><h3>Game series</h3></div><div className={styles.collections}>{gameCollections.filter(item=>item.kind==='series').map(item=><button type="button" key={item.id} onClick={()=>onCollection(item.id)}>{(collectionLogos as Record<string,string>)[item.id]&&<span className={styles.logoPlate} data-series={item.id}><Image className={styles.collectionLogo} src={(collectionLogos as Record<string,string>)[item.id]} alt="" width={100} height={50} unoptimized/></span>}<strong>{item.name}</strong><ArrowUpRight size={16} aria-hidden="true"/></button>)}</div></section>}
      {(!discovery||catalogTab==='games')&&<section aria-label={current?.name??(discovery?'Most played on Steam':'Search results')}><div className={styles.sectionHeading}><h3>{current?'Games':discovery?'Most played on Steam':'Search results'}</h3>{games.length>0&&<span>{games.length} games</span>}</div>
        <div className={styles.gameGrid}>{games.map(game=>{const added=isAdded(game);const selected=selectedIds.includes(game.id);const limitReached=!selected&&selectedIds.length>=selectionLimit;return <div className={styles.game} key={game.id}><button type="button" disabled={added||limitReached} aria-pressed={selected} onClick={()=>{setFocused(false);onPick(game);}} aria-label={added?`${game.name}, already added`:`${selected?"Deselect":"Select"} ${game.name}`}><ProfileGameImage game={game} size={64} className={styles.gameImage}/><div><strong>{game.name}</strong>{current?.kind==='awards'&&<span className={styles.awardBadge} data-winner={(game as LibraryGame & {awardResult?:string}).awardResult==='Winner'}>{(game as LibraryGame & {awardResult?:string}).awardResult??'Nominee'}</span>}{(added||selected)&&<span className={styles.added}>{added?"Already added":"Selected"}</span>}</div>{added||selected?<Check size={18} aria-hidden="true"/>:<Plus size={18} aria-hidden="true"/>}</button><div className={styles.gameCategories}><ProfileGameCategories game={game}/></div></div>;})}</div>
        {!games.length&&<div className={styles.empty}><GameController size={30} aria-hidden="true"/><p role="status">{status||'No games found.'}</p></div>}
        {status&&games.length>0&&<p className={styles.status} role="status">{status}</p>}
        {hasMore&&<button className={styles.more} type="button" disabled={loading} onClick={onMore}>{loading?'Loading…':'Load more games'}</button>}
      </section>}
      {discovery&&catalogTab==='publishers'&&<section><div className={styles.sectionHeading}><h3>Publishers</h3></div><div className={styles.publishers}>{gameCollections.filter(item=>item.kind==='publisher').map(item=><button key={item.id} type="button" onClick={()=>onCollection(item.id)}><GamePublisherLogoIcon className={styles.publisherLogo} publisher={item.id} size={32}/>{item.name}<ArrowUpRight size={14} aria-hidden="true"/></button>)}</div></section>}
    </div>
  </div>;
}
