// Inline article literals only. Keep prose, scores, citations and URLs readable.
const months = "(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)";
const patterns = [
  /[A-Za-z]:\\(?:[A-Za-z0-9_. -]+\\)*[A-Za-z0-9_.-]+/.source,
  /(?:\.{0,2}\/)?(?:[\w.-]+\/)+[\w.-]+\.(?:log|json|ya?ml|properties|txt|jar|exe|zip|png|webp|mp4|mkv)\b/.source,
  /\b[\w.-]+\.(?:properties|txt|jar|json|ya?ml|log|exe|zip|mkv|mp4)\b/.source,
  /\b(?:[\w]+-)*[\w]+=[\w./:-]*[\w/]/.source,
  /\b(?:\d{1,3}\.){3}\d{1,3}(?::\d{1,5})?\b/.source,
  /\b\d+(?:\.\d+){1,3}(?:[–-]\d+(?:\.\d+){1,3})?\+?/.source,
  "\\b\\d{1,2} " + months + "\\s*[–-]\\s*\\d{1,2} " + months + "(?: \\d{4})?\\b",
  "\\b\\d{1,2}(?:[–-]\\d{1,2})? " + months + "(?:[–-]" + months + ")?(?: \\d{4})?\\b",
  "\\b" + months + " \\d{1,2}(?:,? \\d{4})?\\b",
  /\b\d{4}-\d{2}-\d{2}\b/.source,
  /\b\d{1,2}\/\d{1,2}\/\d{4}\b/.source,
  /\b\d{1,2}:\d{2}(?::\d{2})?(?:\s?(?:am|pm|UTC|IST))?\b/i.source,
  /\b(?:Java|OBS(?: Studio)?|Paper|Minecraft|Shotcut)(?: version)? \d+(?:\.\d+)*\+?/.source,
  /\b(?:Settings > Output|Tools > Auto-Configuration Wizard|File > Remux Recordings|Settings > Video|Settings > Audio)\b/.source,
  /\b(?:Start Recording|Stop Recording|Start Streaming|Game Capture|Display Capture|Window Capture|Audio Mixer|Export File|Direct Connection|Multiplayer)\b/.source,
  /\b(?:java -version|whitelist add|whitelist list|online-mode)\b/.source,
  /(?<=\b(?:enter|type) )(?:plugins|stop)\b/.source,
  /(?<![\w.])\.(?:jar|mkv|mp4)\b/.source,
  /\b(?:port \d{2,5}|\d+\s?(?:fps|kbps|Mbps|Hz)|\d{3,4}\s?[x×]\s?\d{3,4})\b/i.source,
];
const literal = new RegExp(patterns.join("|"), "gi");
function automatic(text) {
  const parts = []; let start = 0;
  // Do not turn part of a link or email address into a code chip.
  for (const match of text.matchAll(new RegExp("https?://\\S+|[\\w.+-]+@[\\w.-]+|" + literal.source, "gi"))) {
    if (/^https?:|@/.test(match[0])) continue;
    if (match.index > start) parts.push({ text: text.slice(start, match.index), code: false });
    parts.push({ text: match[0], code: true }); start = match.index + match[0].length;
  }
  if (start < text.length) parts.push({ text: text.slice(start), code: false });
  return parts;
}
export function articleInlineParts(text) {
  const parts = []; let start = 0;
  // Backticks let future authors mark exact UI labels, commands and settings explicitly.
  for (const match of text.matchAll(/`([^`\n]+)`/g)) {
    parts.push(...automatic(text.slice(start, match.index)), { text: match[1], code: true });
    start = match.index + match[0].length;
  }
  parts.push(...automatic(text.slice(start)));
  return parts;
}
