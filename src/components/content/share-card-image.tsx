/* eslint-disable @next/next/no-img-element -- ImageResponse rasterizes img elements. */
import { createElement as h, type CSSProperties, type ReactNode } from "react";
import type { ShareCardArticle } from "@/lib/content/share-card";
const div = (style: CSSProperties, ...children: ReactNode[]) => h("div", { style: { display: "flex", ...style } }, ...children);
type Props = { article: ShareCardArticle; cover: string | null; portrait: string; logo: string; illustration: string | null; story: boolean };
export function ShareCardImage({ article: a, cover, portrait, logo, illustration, story }: Props) {
  const p = { ...a, accent: a.colour };
  const artHeight = a.title.length > 80 ? 240 : 320;
  if (!story) return <div style={{display:"flex",width:"100%",height:"100%",alignItems:"center",justifyContent:"center",fontFamily:"Archivo Narrow",background:"transparent"}}>
    <div style={{display:"flex",width:1144,height:574,borderRadius:40,overflow:"hidden",padding:22,gap:28,backgroundColor:p.soft+"d9",backgroundImage:"linear-gradient(135deg,rgba(255,255,255,0.6),rgba(255,255,255,0.1))",border:"2px solid "+p.line,color:p.ink}}>
      <div style={{display:"flex",width:445,flexShrink:0,flexDirection:"column",gap:18}}>
        <div style={{display:"flex",gap:16,alignItems:"center",height:50,color:p.accent,fontWeight:700,fontSize:30}}><img src={logo} width={62} height={42} alt=""/>INFIRALS</div>
        {cover && <img src={cover} width={445} height={360} alt="" style={{objectFit:"cover",borderRadius:26}}/>}
        <div style={{display:"flex",justifyContent:"space-between",fontSize:24,color:p.accent}}><span>{a.topic} / {a.kind}</span><span>infirals.in</span></div>
      </div>
      <div style={{display:"flex",flex:1,flexDirection:"column",background:"rgba(255,255,255,0.65)",border:"1px solid rgba(255,255,255,0.7)",borderRadius:28,padding:28}}>
        <div style={{display:"flex",fontSize:a.title.length>80?36:43,fontWeight:700,lineHeight:1.1}}>{a.title}</div>
        <div style={{display:"flex",fontSize:25,lineHeight:1.3,color:p.muted,marginTop:18}}>{a.summary}</div>
        <div style={{display:"flex",marginTop:"auto",gap:16,alignItems:"center",border:"1px solid "+p.line,borderRadius:20,padding:14,background:"rgba(255,255,255,0.35)"}}>
          <img src={portrait} width={60} height={60} alt="" style={{borderRadius:30}}/>
          <div style={{display:"flex",flexDirection:"column",gap:4}}><span style={{fontSize:17,color:p.muted}}>Written by</span><span style={{fontSize:23,fontWeight:700,color:p.accent}}>{a.author}</span></div>
        </div>
      </div>
    </div>
  </div>;
  return div({width:'100%',height:'100%',alignItems:'center',justifyContent:'center',fontFamily:'Archivo Narrow',background:'transparent'},
    div({width:984,height:1792,flexDirection:'column',backgroundColor:p.soft+'ac',backgroundImage:'linear-gradient(135deg, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0.05) 46%, rgba(255,255,255,0.18) 100%)',border:`3px solid ${p.line}bb`,boxShadow:'inset 2px 2px 0 rgba(255,255,255,0.7)',borderRadius:64,overflow:'hidden',color:p.ink,padding:'0 20px'},
      div({height:122,alignItems:'center',justifyContent:'space-between',padding:'12px 26px 0',flexShrink:0},
        div({gap:20,alignItems:'center',color:p.accent},h('img',{src:logo,width:78,height:54}),div({fontSize:44,fontWeight:700,letterSpacing:1},'INFIRALS')),
        div({fontSize:30,color:p.accent},a.topic)),
      div({height:70,alignItems:'center',justifyContent:'space-between',padding:'0 28px 16px',color:p.accent,fontSize:30,fontWeight:700,flexShrink:0},a.kind,div({fontSize:27,fontWeight:400},a.id === 'N-ES-BMSD-2026' ? '18 October 2026' : '')),
      div({flex:1,flexDirection:'column',backgroundColor:'rgba(255,255,255,0.55)',backgroundImage:'linear-gradient(145deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.07) 58%, rgba(255,255,255,0.2) 100%)',border:'2px solid rgba(255,255,255,0.65)',boxShadow:'inset 1px 1px 0 rgba(255,255,255,0.6)',borderRadius:44,overflow:'hidden',padding:16},
        h('img',{src:cover,width:908,height:341,style:{borderRadius:30,objectFit:'cover',flexShrink:0}}),
        div({flex:1,flexDirection:'column',padding:'42px 32px 28px'},
          div({fontSize:a.title.length>80?65:78,lineHeight:1.12,fontWeight:700,letterSpacing:-1.8},a.title),
          div({fontSize:41,lineHeight:1.4,color:p.muted,marginTop:28},a.summary),
          div({flex:1,alignItems:'center',justifyContent:'center',minHeight:illustration ? artHeight : 0,paddingTop:14,paddingBottom:14},illustration && h('img',{src:illustration,width:820,height:artHeight,style:{objectFit:'contain',opacity:0.94,borderRadius:24}})),
          div({paddingTop:18,flexDirection:'column'},
            div({border:`2px solid ${p.line}bb`,borderRadius:30,padding:'24px',alignItems:'center',gap:24,background:'rgba(255,255,255,0.42)',boxShadow:'inset 1px 1px 0 rgba(255,255,255,0.8)'},
              h('img',{src:portrait,width:104,height:104,style:{borderRadius:52,objectFit:'cover'}}),
              div({flexDirection:'column',gap:8},div({fontSize:25,color:p.muted},'Written by'),div({fontSize:34,fontWeight:700,color:p.accent},a.author)))))),
      div({height:132,alignItems:'center',justifyContent:'space-between',padding:'0 28px',color:p.accent,flexShrink:0},
        div({fontSize:32},'infirals.in'),
        div({border:`2px solid ${p.accent}`,borderRadius:48,padding:'16px 30px',fontSize:30,fontWeight:700,gap:18,alignItems:'center'},'Read article',h('svg',{width:28,height:28,viewBox:'0 0 24 24',fill:'none',stroke:p.accent,strokeWidth:1.6},h('path',{d:'M4 12h16m-6-6 6 6-6 6'}))))));

}
