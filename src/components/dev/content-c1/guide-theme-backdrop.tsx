import g from "./guide-article.module.css";

// Original vector scenery: a page-theme ornament, independent of article data.
export function GuideThemeBackdrop() {
  return <div className={g.themeBackdrop} aria-hidden="true">
    <svg className={g.treeScene} viewBox="0 0 320 1000" fill="none" focusable="false">
      <path d="M78 840c9-171 9-330-23-534 48 182 58 372 48 533Z" fill="#315c4c" />
      <path d="M74 615c-69-42-98-98-86-168 69 26 108 94 86 168Zm7-103c61-37 89-94 75-160-58 22-92 85-75 160ZM64 416C8 383-14 328 0 274c57 29 82 79 64 142Zm1-88c51-28 64-83 42-131-43 28-61 74-42 131Zm-7-74c-47-16-69-58-59-106 47 18 69 55 59 106Z" fill="#3d7159" />
      <path d="M75 613 9 479m72 33 60-125M64 416 13 302m52 26 32-97m-39 23-46-81" stroke="#9bba80" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M118 844c18-94 41-172 87-243-27 83-48 161-56 246Z" fill="#315c4c" />
      <path d="M164 747c-37-30-45-72-27-113 36 27 49 68 27 113Zm15-51c42 0 73-27 80-71-43 0-75 26-80 71Zm20-68c-18-34-8-70 23-93 20 35 12 71-23 93Z" fill="#79936a" />
      <path d="M2 859c77-41 144-34 229-7m-200 22c62-20 127-20 177 0" stroke="#315c4c" strokeWidth="2.5" strokeLinecap="round" />
      <path d="m145 128 9-13 10 12m41 122 8-9 9 10m-8 194 12-13 12 13" stroke="#315c4c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m186 304 5 8 9 1-6 7 1 9-9-4-8 4 2-9-6-7 9-1Z" fill="#bd7154" />
    </svg>
    <svg className={g.moonScene} viewBox="0 0 320 760" fill="none" focusable="false">
      <path d="M194 87c-50 12-87 59-80 111 6 48 46 81 94 77-32-16-54-43-57-77-5-42 11-79 43-111Z" fill="#d6a944" />
      <path d="M188 95c-42 24-58 75-41 119" stroke="#f9e8b8" strokeWidth="2" strokeLinecap="round" />
      <path d="m237 178 4 13 13 4-13 4-4 13-4-13-13-4 13-4Zm-124 130 3 10 10 3-10 3-3 10-3-10-10-3 10-3Z" fill="#315c4c" />
      <path d="M281 603c-35-88-48-159-39-230 10 90 30 164 63 224Z" fill="#315c4c" />
      <path d="M260 489c-54-10-84-46-85-96 54 7 87 43 85 96Zm-11-64c43-21 64-59 52-101-43 17-64 53-52 101Zm31 123c-48 6-83-18-98-61 48-8 83 13 98 61Z" fill="#66876a" />
      <path d="m252 479-61-69m59 6 39-72m-14 196-77-40" stroke="#c3d5a1" strokeWidth="2" strokeLinecap="round" />
      <path d="M124 609c52-8 96 9 152 40m-133-23c47 1 83 14 115 32" stroke="#bd7154" strokeWidth="2" strokeLinecap="round" />
      <path d="m267 80 9-9 10 10m-93 471 8-7 7 7" stroke="#315c4c" strokeWidth="2" strokeLinecap="round" />
    </svg>
    <svg className={g.lowerScene} viewBox="0 0 1600 550" preserveAspectRatio="none" fill="none" focusable="false">
      <path d="m113 267 17-13 18 16m1269-45 17-16 18 16m-64-61 12-10 12 13" stroke="#365e4d" strokeWidth="3" strokeLinecap="round" />
    </svg>
  </div>;
}
