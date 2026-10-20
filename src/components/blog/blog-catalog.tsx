"use client";

import { useId, useState } from "react";
import { m } from "motion/react";
import { MagnifyingGlassIcon, GameControllerIcon, BookOpenIcon, LeafIcon, SquaresFourIcon } from "@phosphor-icons/react";
import { blogPosts } from "@/content/blog";
import { BlogCard } from "./blog-card";
import { useBlogMotionEnabled } from "./blog-ui-motion";
import styles from "./blog.module.css";

const topics = ["All", "Wellbeing", "Esports", "Education"];
const topicIcons = [SquaresFourIcon, LeafIcon, GameControllerIcon, BookOpenIcon];
export function BlogCatalog() {
  const motionEnabled = useBlogMotionEnabled();
  const [search, setSearch] = useState("");
  const [topic, setTopic] = useState("All");
  const [format, setFormat] = useState("All");
  const [sort, setSort] = useState("latest");
  const id = useId();
  const query = search.trim().toLowerCase();
  const posts = blogPosts.filter(post => (topic === "All" || post.topic === topic) && (format === "All" || post.format === format) && `${post.title} ${post.excerpt} ${post.topic} ${post.author}`.toLowerCase().includes(query)).sort((a,b) => sort === "title" ? a.title.localeCompare(b.title) : b.published.localeCompare(a.published));
  const reset = () => { setSearch(""); setTopic("All"); setFormat("All"); setSort("latest"); };
  return <div className={styles.catalog}>
    <aside className={styles.filters} aria-label="Blog filters">
      <label className={styles.search}><MagnifyingGlassIcon size={16} aria-hidden="true"/><span className="sr-only">Search articles</span><input type="search" placeholder="Search" value={search} onChange={event => setSearch(event.target.value)}/></label>
      <div className={styles.filterBox}><h2>FILTER VIEW</h2>
        <label className={styles.selectFilter}><span>Article type</span><select value={format} onChange={event => setFormat(event.target.value)}><option value="All">All articles</option><option value="Guide">Guides</option><option value="Analysis">Analysis</option><option value="Opinion">Opinion</option></select></label>
        <label className={styles.selectFilter}><span>Sort by</span><select value={sort} onChange={event => setSort(event.target.value)}><option value="latest">Latest first</option><option value="title">Title A–Z</option></select></label>
        <fieldset className={styles.topicChips}><legend>Explore topics</legend>{topics.map((item,index) => { const TopicIcon = topicIcons[index]; return <m.label key={item} whileHover={motionEnabled ? { y: -2 } : undefined} whileTap={motionEnabled ? { scale: 0.97 } : undefined} transition={{duration:0.18}}><input type="radio" name={id} value={item} checked={topic === item} onChange={() => setTopic(item)}/><TopicIcon size={15} aria-hidden="true"/>{item}</m.label>; })}</fieldset>
        {(search || topic !== "All" || format !== "All" || sort !== "latest") && <button type="button" onClick={reset}>Clear filters</button>}
      </div>
    </aside>
    <div><div className={styles.resultsMeta}><span role="status" aria-live="polite">{posts.length} {posts.length === 1 ? "article" : "articles"}</span><span>PLAY / CREATE / BELONG</span></div>
      {posts.length ? <div className={styles.grid}>{posts.map(post => <BlogCard post={post} key={post.slug} animated/>)}</div> : <div className={styles.empty}><h2>NO ARTICLES FOUND.</h2><p>Try a different search or explore all topics.</p><button type="button" onClick={reset}>Show all articles</button></div>}
    </div>
  </div>;
}
