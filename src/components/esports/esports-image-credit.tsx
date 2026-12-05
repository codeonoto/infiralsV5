import { CameraIcon, ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr";
import s from "./esports-image-credit.module.css";
import frame from "./event-card-frame.module.css";

export function EventArtworkCredit({ credit, source }: { credit: string; source?: string }) {
  return <div className={frame.credit}><EsportsImageCredit credit={credit} source={source}/></div>;
}

export function EsportsImageCredit({ credit, source }: { credit: string; source?: string }) {
  const content = <><CameraIcon size={13} aria-hidden="true" /><span>{credit}</span></>;
  return source
    ? <a className={s.credit} href={source} target="_blank" rel="noreferrer" data-esports-image-credit>
        {content}<ArrowUpRightIcon size={12} aria-hidden="true" />
      </a>
    : <small className={s.credit} data-esports-image-credit>{content}</small>;
}
