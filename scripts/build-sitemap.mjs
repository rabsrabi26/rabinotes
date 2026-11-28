// Builds sitemap.xml from assets/posts.js. Run from anywhere in the repository: node scripts/build-sitemap.mjs
// Each <lastmod> is the date of the commit that last changed that note, so it needs the full git history.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const SITE = 'https://blog.rabsrabi.com/';
const POSTS = 'assets/posts.js';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
process.chdir(git('rev-parse', '--show-toplevel').trim());
if (git('rev-parse', '--is-shallow-repository').trim() === 'true') throw new Error('Full git history is needed (fetch-depth: 0).');

function readPosts(commit) {
  const context = { window: {} };
  runInNewContext(git('show', `${commit}:${POSTS}`), context, { timeout: 1000 });
  const posts = context.window.RABI_POSTS;
  if (!Array.isArray(posts)) throw new Error(`${POSTS} does not define window.RABI_POSTS as a list.`);
  return posts;
}
// Same note, same text, whatever order its fields are saved in.
const fingerprint = post => JSON.stringify(Object.keys(post).sort().map(key => [key, post[key]]));
const lastChange = (...paths) => git('log', '-1', '--first-parent', '--format=%cI', '--', ...paths).trim();

const current = readPosts('HEAD');
const notes = new Map();
for (const post of current) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug || '')) throw new Error(`Bad or missing slug: ${JSON.stringify(post.slug)}`);
  if (notes.has(post.slug)) throw new Error(`Two notes use the slug "${post.slug}".`);
  notes.set(post.slug, { print: fingerprint(post), lastmod: '', open: true });
}

// Walk back through history until each note differs from how it reads today.
const history = git('log', '--first-parent', '--format=%H %cI', '--', POSTS).trim().split('\n');
for (const line of history) {
  if (![...notes.values()].some(note => note.open)) break;
  const [commit, date] = line.split(' ');
  let older;
  try { older = new Map(readPosts(commit).map(post => [post.slug, fingerprint(post)])); }
  catch { break; } // an old version that cannot be read ends the search
  for (const [slug, note] of notes) {
    if (!note.open) continue;
    if (older.get(slug) === note.print) note.lastmod = date;
    else note.open = false;
  }
}

const entry = (loc, lastmod) => `  <url><loc>${loc}</loc><lastmod>${lastmod}</lastmod></url>`;
const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  entry(SITE, lastChange(POSTS, 'index.html')),
  ...[...notes].map(([slug, note]) => entry(`${SITE}post.html?slug=${slug}`, note.lastmod)),
  '</urlset>', ''
].join('\n');
writeFileSync('sitemap.xml', xml);
console.log(`sitemap.xml: home page and ${notes.size} notes`);
