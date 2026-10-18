import {createHash} from 'node:crypto';
export function profileShareImageId(value){return 'photo-'+createHash('sha256').update(JSON.stringify(['square-thumbnail-v3',value.avatarURL??'',value.displayName,value.bio])).digest('hex').slice(0,16);}
