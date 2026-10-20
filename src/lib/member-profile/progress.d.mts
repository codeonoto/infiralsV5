export type PublicProgress = {xp:number;level:number;fill:number;remaining:number;unlocked:number;achievementTotal:number};
export type MemberProgress = {today:string;claimDates:string[];missions:{id:string;title:string;xp:number;section:string}[];events:{title:string;xp:number;at:string}[];xp:number;level:number;fill:number;remaining:number;categories:Record<string,number>;achievements:{id:string;title:string;detail:string;unlocked:boolean}[];history:{label:string;xp:number}[];claimed:boolean;streak:number;nextReset:string;claims:number;rewards:number};
export function levelProgress(xp?:number):{xp:number;level:number;fill:number;remaining:number};
export function readProgress(db:unknown,owner:string,publicOnly?:boolean):Promise<MemberProgress|PublicProgress>;

export function levelRequirement(level:number):number;

export function levelThreshold(level:number):number;
export function progressExtras(rows:{reward_key:string;category:string;xp:number;created_at:string}[],today:string):Pick<MemberProgress,"today"|"claimDates"|"missions"|"events">;
