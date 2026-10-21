/* eslint-disable @next/next/no-img-element -- Local flag SVGs are inlined by the poster export. */
import {Fragment} from 'react';
import {profileTextParts} from '@/lib/member-profile/flag-text.mjs';
import styles from './profile-text.module.css';

export function ProfileText({children}:{children:string}) {
 return <>{profileTextParts(children).map((part,index)=>part.flag
  ? <img key={index} className={styles.flag} data-profile-flag={part.flag} src={`/assets/emoji/flags/${part.flag}.svg`} width={24} height={18} alt={part.text} draggable={false}/>
  : <Fragment key={index}>{part.text}</Fragment>)}</>;
}
