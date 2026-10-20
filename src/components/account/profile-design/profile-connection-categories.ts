export const followerProviders = new Set(["youtube","instagram","x","linkedin","twitch"]);
export function belongsInSocialHub(id:string,connection:{count?:number;countSource?:string}) {
 return !["discord","spotify","github"].includes(id)&&connection.count!==undefined;
}
