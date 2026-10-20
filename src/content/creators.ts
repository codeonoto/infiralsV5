export type CreatorProfile = {
  id: string;
  name: string;
  gender: "male" | "female";
  avatar?: string;
  banner?: string;
  tags: string[];
  subscriberCount?: string;
  message?: string;
  founder?: boolean;
  verifiedAt?: string;
  socials: {youtube: string | null; instagram: string | null; discord: string | null};
};

// Public channel snapshots checked 2026-10-08. Unknown socials stay null.
const asset = (slug: string, kind: "avatar" | "banner") => `/assets/landing/creators/${slug}-${kind}.webp`;
export const creators: CreatorProfile[] = [
  {id:"sblockgamer",name:"SBlockGamer",gender:"male",founder:true,avatar:asset("sblockgamer","avatar"),banner:asset("sblockgamer","banner"),subscriberCount:"23.3K",tags:["MINECRAFT","VALORANT","GTA V","BGMI","STORY MODE"],message:"Minecraft SMP & survival. Valorant, GTA V & BGMI. Live streams where we play, laugh and vibe together.",socials:{youtube:"https://www.youtube.com/@SBlockGamer",instagram:"https://www.instagram.com/_ig_sblockgamer__/",discord:"https://discord.gg/J2ZNqmz6Wa"}},
  {id:"dark-radian",name:"Dark Radian",gender:"male",avatar:asset("dark-radian","avatar"),banner:asset("dark-radian","banner"),subscriberCount:"7.25K",tags:["MINECRAFT","ROBLOX","BOMBANANA"],message:"Minecraft & Roblox challenges. Bombanana funny clips.",socials:{youtube:"https://www.youtube.com/@Dark_Radian",instagram:null,discord:"https://discord.gg/Yzz8j8NW3M"}},
  {id:"rupesh-plays",name:"Rupesh Plays",gender:"male",avatar:asset("rupeshplays69","avatar"),banner:asset("rupeshplays69","banner"),subscriberCount:"200",tags:["MINECRAFT"],message:"Minecraft builds and Spirals MC collaborations.",socials:{youtube:"https://www.youtube.com/@rupeshplays69",instagram:null,discord:null}},
  {id:"kyuu",name:"kyuu",gender:"male",avatar:asset("kyuu3063","avatar"),subscriberCount:"84",tags:["VALORANT"],message:"I play games. Valorant clips, ranked highlights and montages.",socials:{youtube:"https://www.youtube.com/@kyuu3063",instagram:null,discord:null}},
  {id:"miss-unknown",name:"Miss Unknown",gender:"female",avatar:asset("missunknown","avatar"),banner:asset("missunknown","banner"),subscriberCount:"2.42K",tags:["VALORANT","SUPERMARKET SIM","VARIETY"],message:"Valorant, Supermarket Simulator and gaming walkthroughs. Vlogs, reactions and more.",socials:{youtube:"https://www.youtube.com/@MissUnknown",instagram:"https://www.instagram.com/missunknown_67/",discord:"https://discord.gg/6jPC7WV"}},
  {id:"zycolx",name:"ZycolX",gender:"male",avatar:asset("zycolx","avatar"),banner:asset("zycolx","banner"),subscriberCount:"5.19K",tags:["VALORANT","MINECRAFT","VARIETY"],message:"Valorant clutches, ranked games & highlights. Minecraft survival, challenges, builds & adventures.",socials:{youtube:"https://www.youtube.com/@zycolx",instagram:null,discord:null}},
].map(creator => ({...creator,verifiedAt:"2026-10-08"})) as CreatorProfile[];
