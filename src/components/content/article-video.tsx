import s from "./article-video.module.css";

export function ArticleVideo({ videoId, title }: { videoId: string; title: string }) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) return null;
  return <div className={s.frame}>
    <iframe src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0`} title={title} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
  </div>;
}
