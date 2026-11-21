"use client";

import Link from "next/link";
import {DropdownMenu} from "radix-ui";
import {ArticleIcon,CaretDownIcon,CheckIcon,GameControllerIcon,HouseIcon,ListIcon,SquaresFourIcon,type Icon} from "@phosphor-icons/react";
import type {CSSProperties} from "react";
import {workspaceLinks} from "@/lib/esports/studio-permissions.mjs";
import s from "./workspace-switcher.module.css";

const names={"/admin":"Dashboard","/admin/articles":"Article Room","/admin/esports":"Esport Studio"};
const icons={dashboard:SquaresFourIcon,article:ArticleIcon,esports:GameControllerIcon};
type Options={mode:"light"|"dark";theme?:CSSProperties};

export function WorkspaceSwitcher({role,current,mode,theme,allowNavigation}:{role:string;current:keyof typeof names;allowNavigation?:()=>boolean}&Options){
  const links=workspaceLinks(role);
  return <DropdownMenu.Root>
    <DropdownMenu.Trigger className={s.trigger} aria-label={`Switch workspace, current workspace ${names[current]}`}>
      <SquaresFourIcon size={16} aria-hidden="true"/><span>{names[current]}</span><CaretDownIcon size={13} aria-hidden="true"/>
    </DropdownMenu.Trigger>
    <DropdownMenu.Portal>
      <DropdownMenu.Content className={s.menu} align="start" sideOffset={7} collisionPadding={12} style={{...theme,colorScheme:mode}}>
        <DropdownMenu.Label className={s.label}>Workspaces</DropdownMenu.Label>
        {links.map(({href,label,icon})=>{
          const Icon=icons[icon as keyof typeof icons];
          const selected=href===current;
          return <DropdownMenu.Item asChild key={href}>
            <Link className={s.item} href={href} aria-current={selected?"page":undefined} onClick={event=>{
              if(allowNavigation&&!allowNavigation())event.preventDefault();
            }}>
              <Icon size={17} aria-hidden="true"/><span>{names[href as keyof typeof names]??label}</span>
              {selected&&<CheckIcon size={15} aria-hidden="true"/>}
            </Link>
          </DropdownMenu.Item>;
        })}
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  </DropdownMenu.Root>;
}

export type SectionOption={id:string;label:string;icon:Icon;group?:string;count?:number};
export function MobileSectionMenu({current,sections,onSelect,mode,theme}:{current:string;sections:SectionOption[];onSelect:(id:string)=>void}&Options){
  return <div className={s.mobileSections}><DropdownMenu.Root>
    <DropdownMenu.Trigger className={s.trigger} aria-label="Open section menu">
      <ListIcon size={16} aria-hidden="true"/><span>Sections</span><CaretDownIcon size={13} aria-hidden="true"/>
    </DropdownMenu.Trigger>
    <DropdownMenu.Portal>
      <DropdownMenu.Content className={s.menu} align="end" sideOffset={7} collisionPadding={12} style={{...theme,colorScheme:mode}}>
        {sections.map((section,index)=><div key={section.id} role="presentation">
          {section.group&&section.group!==sections[index-1]?.group&&<DropdownMenu.Label className={s.label}>{section.group}</DropdownMenu.Label>}
          <DropdownMenu.Item className={s.item} aria-current={current===section.id?"page":undefined} onSelect={()=>onSelect(section.id)}>
            <section.icon size={17} aria-hidden="true"/><span>{section.label}{section.count?` (${section.count})`:""}</span>
            {current===section.id&&<CheckIcon size={15} aria-hidden="true"/>}
          </DropdownMenu.Item>
        </div>)}
        <DropdownMenu.Separator className={s.separator}/>
        <DropdownMenu.Item asChild><Link href="/" className={s.item}><HouseIcon size={17} aria-hidden="true"/><span>Back to website</span></Link></DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  </DropdownMenu.Root></div>;
}
