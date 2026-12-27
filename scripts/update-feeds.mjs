// Refreshes _data/feeds.json from public YouTube and Substack feeds. No API keys needed.
// A source that fails keeps its previous content, so the page never shows an empty section.
import { readFile, writeFile } from "node:fs/promises";

const CHANNEL = "UCyEa0IA07XnlS1Zy1mFZW7Q";
const SUBSTACK = "https://lifemeetscode.substack.com";
const YOUTUBE = "https://www.youtube.com/feeds/videos.xml";
const OUT = new URL("../_data/feeds.json", import.meta.url);

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s) =>
  s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (m, hex, dec, name) =>
    hex || dec ? String.fromCodePoint(parseInt(hex ?? dec, hex ? 16 : 10)) : ENTITIES[name] ?? m);
const tag = (xml, name) => {
  const text = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`))?.[1].trim() ?? "";
  const cdata = text.match(/^<!\[CDATA\[([\s\S]*)\]\]>$/);
  return cdata ? cdata[1].trim() : decode(text);
};
const blocks = (xml, name) => xml.match(new RegExp(`<${name}>[\\s\\S]*?</${name}>`, "g")) ?? [];

async function get(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

async function videos(query) {
  const found = blocks(await get(`${YOUTUBE}?${query}`), "entry")
    .filter((e) => !e.includes("youtube.com/shorts/"))
    .map((e) => ({ id: tag(e, "yt:videoId"), title: tag(e, "title"), date: tag(e, "published").slice(0, 10) }))
    .filter((v) => /^[\w-]{11}$/.test(v.id) && v.title)
    .sort((a, b) => b.date.localeCompare(a.date));
  if (!found.length) throw new Error("no videos in feed");
  return found;
}

async function latest() {
  const [{ id, title }] = await videos(`channel_id=${CHANNEL}`);
  const large = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`; // not every video has one
  const { ok } = await fetch(large, { method: "HEAD", signal: AbortSignal.timeout(20_000) });
  return { id, title, image: ok ? large : `https://i.ytimg.com/vi/${id}/hqdefault.jpg` };
}

async function newsletter() {
  const found = blocks(await get(`${SUBSTACK}/feed`), "item")
    .map((i) => ({ title: tag(i, "title"), text: tag(i, "description"), url: tag(i, "link") }))
    .filter((p) => p.title && p.url.startsWith(`${SUBSTACK}/`))
    .slice(0, 3);
  if (!found.length) throw new Error("no posts in feed");
  return found;
}

const previous = JSON.parse(await readFile(OUT, "utf8").catch(() => "{}"));
let failures = 0;
const keepOnError = (name, promise, old) =>
  promise.catch((e) => {
    failures++;
    console.log(`::warning::${name}: ${e.message}, ${old ? "keeping previous content" : "and nothing saved yet"}`);
    return old;
  });

const ids = (await readFile(new URL("../_data/playlists.yml", import.meta.url), "utf8")).match(/(?<=^\s*id:\s*)[\w-]+/gm);
const [video, posts, ...lists] = await Promise.all([
  keepOnError("Latest video", latest(), previous.latest),
  keepOnError("Newsletter", newsletter(), previous.newsletter),
  ...ids.map((id) => keepOnError(`Playlist ${id}`, videos(`playlist_id=${id}`).then((v) => v.slice(0, 5)), previous.playlists?.[id])),
]);

const feeds = {
  month: new Date().toISOString().slice(0, 7), // changes monthly, so the repo stays active and GitHub keeps the schedule on
  latest: video,
  newsletter: posts,
  playlists: Object.fromEntries(ids.map((id, i) => [id, lists[i]])),
};
await writeFile(OUT, JSON.stringify(feeds, null, 2) + "\n");
console.log(`Feeds updated, ${failures} failed. Latest video: ${video?.title}`);
