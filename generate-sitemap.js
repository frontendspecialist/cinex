// Usage: TMDB_API_KEY=xxxx node generate-sitemap.js   (run before each deploy)
// Writes sitemap.xml + sitemap.html with every page AND movie/TV route (/movie/603-the-matrix).
const fs = require('fs');
const B = 'https://cinex-eosin.vercel.app', KEY = process.env.TMDB_API_KEY, D = new Date().toISOString().slice(0, 10);
const slug = t => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'title';
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const pages = [['/', 'Home', '1.0', 'daily'], ['/movies', 'Popular Movies', '0.9', 'daily'], ['/tv', 'Popular TV Shows', '0.9', 'daily'], ['/trending', 'Trending', '0.9', 'daily'], ['/top-rated', 'Top Rated Movies', '0.8', 'weekly'], ['/upcoming', 'Upcoming Movies', '0.8', 'weekly'], ['/live-tv', 'Live TV', '0.8', 'daily']];
const feeds = [['movie', '/movie/popular'], ['movie', '/movie/top_rated'], ['movie', '/movie/upcoming'], ['tv', '/tv/popular'], ['tv', '/tv/top_rated'], ['all', '/trending/all/week']];
async function get(path) {
  const r = await fetch(`https://api.themoviedb.org/3${path}&api_key=${KEY}`);
  return r.ok ? (await r.json()).results || [] : [];
}
(async () => {
  if (!KEY) throw new Error('Set TMDB_API_KEY');
  const items = new Map();
  for (const [t, f] of feeds) for (let p = 1; p <= 5; p++) for (const x of await get(`${f}?page=${p}`)) {
    const type = t === 'all' ? x.media_type : t; if (type !== 'movie' && type !== 'tv') continue;
    const title = x.title || x.name; items.set(type + x.id, {path: `/${type}/${x.id}-${slug(title)}`, title, type});
  }
  const all = [...items.values()];
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  for (const [r, , pr, cf] of pages) xml += `  <url><loc>${B}${r}</loc><lastmod>${D}</lastmod><changefreq>${cf}</changefreq><priority>${pr}</priority></url>\n`;
  xml += `  <url><loc>${B}/sitemap.html</loc><lastmod>${D}</lastmod><changefreq>weekly</changefreq><priority>0.3</priority></url>\n`;
  for (const i of all) xml += `  <url><loc>${B}${i.path}</loc><lastmod>${D}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>\n`;
  fs.writeFileSync('sitemap.xml', xml + '</urlset>\n');
  const li = a => a.map(i => `<li><a href="${i.path}">${esc(i.title)}</a></li>`).join('');
  const list = (h, t) => `<h2>${h}</h2><ul>${li(all.filter(i => i.type === t))}</ul>`;
  const base = fs.readFileSync('sitemap.html', 'utf8').replace(/<h2>Movie &amp; TV routes<\/h2>.*?<\/p>/s, list('Movies', 'movie') + list('TV Shows', 'tv'));
  fs.writeFileSync('sitemap.html', base);
  console.log('routes:', pages.length + all.length);
})();