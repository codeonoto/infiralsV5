"use client";

import { useId, useRef, useState } from "react";
import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import { blogPosts as defaultPosts, type BlogPost } from "@/content/blog";
import { blogTheme } from "@/lib/content/blog-theme";
import { BlogCard } from "./blog-card";
import { ContentSelect } from "../content/content-select";
import h from "../dev/content-c1/guides-home.module.css";
import c from "../content/content.module.css";
import theme from "../content/themes.module.css";
import s from "./blog-guide.module.css";

export function BlogCatalog({posts:blogPosts=defaultPosts}:{posts?:BlogPost[]}) {
  const [search, setSearch] = useState("");
  const [topic, setTopic] = useState("All");
  const [format, setFormat] = useState("All");
  const [sort, setSort] = useState("latest");
  const field = useRef<HTMLInputElement>(null);
  const id = useId();
  const topics = ["All", ...new Set(blogPosts.map(post => post.topic))];
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = blogPosts.filter(post => words.every(word => (post.title + " " + post.excerpt + " " + post.topic + " " + post.author).toLowerCase().includes(word)));
  const posts = matches.filter(post => (topic === "All" || post.topic === topic) && (format === "All" || post.format === format)).sort((a, b) => sort === "title" ? a.title.localeCompare(b.title) : Date.parse(b.published) - Date.parse(a.published) || a.slug.localeCompare(b.slug));
  const reset = () => { setSearch(""); setTopic("All"); setFormat("All"); setSort("latest"); field.current?.focus(); };
  return <section id="blog-library" className={h.library + " " + c.catalog} aria-label="Blog library"><div className={h.sectionInner}>
    <div className={h.sectionHeading}><div><span className={h.eyebrow}>The blog</span><h2>Find your next read.</h2></div></div>
    <div className={h.libraryControls + " " + c.catalogControls + " " + s.controls}>
      <div><label htmlFor={id + "-search"}>Search articles</label><div className={h.searchField}><MagnifyingGlassIcon size={19} aria-hidden="true" /><input ref={field} id={id + "-search"} className={c.searchInput} type="search" placeholder="Search by title or topic" value={search} onChange={event => setSearch(event.target.value)} />{search && <button type="button" aria-label="Clear search" onClick={() => { setSearch(""); field.current?.focus(); }}><XIcon size={17} aria-hidden="true" /></button>}</div></div>
      <ContentSelect id={id + "-format"} label="Article type" value={format} onValueChange={setFormat} topic="blog" options={[{ value: "All", label: "All articles" }, { value: "Guide", label: "Guides" }, { value: "Analysis", label: "Analysis" }, { value: "Opinion", label: "Opinion" }]} />
      <ContentSelect id={id + "-sort"} label="Sort by" value={sort} onValueChange={setSort} topic="blog" options={[{ value: "latest", label: "Latest" }, { value: "title", label: "Title A to Z" }]} />
      <div className={h.topicFilters + " " + c.topicFilters + " " + s.topicRow} role="group" aria-label="Filter by topic"><span>Explore topics</span><div className={s.topicChoices}>{topics.map(item => <button key={item} type="button" className={theme.theme} data-topic={item === "All" ? "blog" : blogTheme(item)} aria-pressed={topic === item} onClick={() => setTopic(item)}>{item}<span className={c.topicCount}>{matches.filter(post => item === "All" || post.topic === item).length}</span></button>)}</div>{(search || topic !== "All" || format !== "All" || sort !== "latest") && <button type="button" className={s.clearFilters} onClick={reset}>Clear filters</button>}</div>
    </div>
    <p className={c.resultAnnouncement} role="status" aria-live="polite">{posts.length} {posts.length === 1 ? "article" : "articles"}</p>
    <div className={h.cardGrid + " " + c.catalogGrid}>{posts.map(post => <BlogCard post={post} key={post.slug} />)}</div>
    {!posts.length && <div className={h.emptyLibrary}><h3>No articles match that search.</h3><p>Try a different phrase or clear the filters.</p><button type="button" className={h.outline} onClick={reset}>Clear search &amp; filters</button></div>}
  </div></section>;
}
