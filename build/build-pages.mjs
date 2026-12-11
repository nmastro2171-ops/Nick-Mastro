// NickMastro.com: builds a separate page for every article, plus the sitemap.
//
// The articles live in site/index.html (the `const P=[ ... ]` list), which is also the
// home page that shows the short summaries. After adding or editing an article there, run:
//
//     node build/build-pages.mjs
//
// and commit site/. Each article gets its own page at /<id>/ (the police contract story
// keeps its older /police-contract/ address). No packages needed.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SITE = path.join(ROOT, 'site');
const DOMAIN = 'https://nickmastro.com';
const SLUG = { 'police-contract-2026': 'police-contract' }; // keep in sync with index.html
const urlOf = (p) => `/${SLUG[p.id] || p.id}/`;

const home = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');

// ---- pull the article list and the picture helpers out of the home page script
const from = home.indexOf('const P=[');
const to = home.indexOf('const lead=P.find');
if (from < 0 || to < 0) throw new Error('Could not find the article list in site/index.html');
const { P, thumb, city } = new Function(home.slice(from, to) + '\nreturn {P, thumb, city};')();

const css = home.slice(home.indexOf('<style>') + 7, home.indexOf('</style>'));
const between = (a, b) => { const i = home.indexOf(a); return home.slice(i, home.indexOf(b, i) + b.length); };
const topBar = between('<div class="top">', '</div></div>');
const nav = between('<nav aria-label="Sections">', '</nav>');
const newsletter = between('<section class="news" id="contact">', '</section>');
const footer = between('<footer>', '</footer>');
const fontsHead = between('<link rel="icon"', 'display=swap" rel="stylesheet">');

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lk = (t, u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`;

// Same body format the home page used: strings ("## " heading, "### " subheading, "> " pull
// quote, otherwise a paragraph) and objects ({img}, {links}, {ul}, {table}, {about}).
function block(t) {
  if (typeof t !== 'string') {
    if (t.img) return `<figure class="fig-img"><img src="${esc(t.img)}" alt="${esc(t.alt || '')}" width="${t.w || ''}" height="${t.h || ''}" loading="lazy"></figure>`;
    if (t.links) return `<ul class="srcs">${t.links.map(([a, u]) => `<li>${lk(a, u)}</li>`).join('')}</ul>`;
    if (t.ul) return `<ul class="qs">${t.ul.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
    if (t.table) {
      const [h, ...r] = t.table;
      return `<div class="scroll"><table class="dt"><thead><tr>${h.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${r.map((row) => `<tr>${row.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    }
    if (t.about) return `<p class="about-auth">${esc(t.about)}</p>`;
    return '';
  }
  if (t.startsWith('### ')) return `<h3 class="rh4">${esc(t.slice(4))}</h3>`;
  if (t.startsWith('## ')) return `<h2 class="rh">${esc(t.slice(3))}</h2>`;
  if (t.startsWith('> ')) return `<p class="pull">${esc(t.slice(2))}</p>`;
  return `<p>${esc(t)}</p>`;
}

const pageCss = `
.tag{font:500 19px/1.3 Oswald,sans-serif}
.story{max-width:780px;margin:26px auto 10px;background:#fff;border:1px solid var(--rule);border-top:6px solid var(--maroon)}
.story .rh{font-size:24px;color:var(--maroon);margin:28px 0 10px;padding-top:14px;border-top:3px solid var(--gold)}
.crumbs{max-width:780px;margin:22px auto 0;padding:0 4px;font:500 15px/1.2 Oswald,sans-serif}
.crumbs a{color:var(--link);text-decoration:none}
.crumbs a:hover{text-decoration:underline}
.morestories{max-width:1100px;margin:34px auto 44px}
.morestories h2{font-size:26px;margin:0 0 14px}
.morestories .grid a.card{text-decoration:none;color:inherit}
.more{display:inline-block;font:600 15px/1 Oswald,sans-serif;color:var(--link);text-decoration:none;margin:0 16px 16px}
.share{display:flex;gap:10px;flex-wrap:wrap;margin:24px 0 4px}
.share a{font:600 15px/1 Oswald,sans-serif;text-decoration:none;color:#fff;background:var(--maroon);padding:11px 14px}
.share a:hover{background:var(--link)}
`;

function page(p, i) {
  const url = urlOf(p);
  const canonical = DOMAIN + url;
  const desc = p.dek.length > 160 ? p.dek.slice(0, 157).replace(/\s\S*$/, '') + '…' : p.dek;
  const ogImage = p.hero ? `${DOMAIN}/${p.hero.replace(/^\//, '')}` : `${DOMAIN}/logo-round.webp`;
  const ogImageFinal = p.id === 'police-contract-2026' ? `${DOMAIN}/img/salary-comparison-share.jpg` : ogImage;
  const by = p.byline ? `${esc(p.byline)}<br>${esc(p.date)} · ${p.min} min read` : `By Nick Mastrogiorgio${p.date ? ' · ' + esc(p.date) : ''} · ${p.min} min read`;
  const showHero = p.hero && !(p.body || []).some((b) => b && b.img === p.hero);
  const art = showHero ? `<div class="art hero"><img src="${esc(p.hero)}" alt="${esc(p.heroAlt || '')}"></div>`
    : `<div class="art">${p.lead || p.id === 'retirement-dinner' ? city() : thumb(p.art, i)}</div>`;
  const others = P.filter((x) => x !== p);
  const related = [...others.filter((x) => x.cat === p.cat), ...others.filter((x) => x.cat !== p.cat)].slice(0, 3);
  const ld = {
    '@context': 'https://schema.org', '@type': 'NewsArticle', headline: p.title, description: p.dek,
    mainEntityOfPage: canonical, image: ogImageFinal, articleSection: p.cat,
    author: { '@type': 'Person', name: 'Nick Mastrogiorgio', url: DOMAIN + '/#about' },
    publisher: { '@type': 'Organization', name: 'NickMastro.com', logo: { '@type': 'ImageObject', url: DOMAIN + '/logo-round.webp' } },
  };
  const d = Date.parse(p.date);
  if (!Number.isNaN(d)) ld.datePublished = new Date(d).toISOString().slice(0, 10);
  const shareText = encodeURIComponent(p.title);
  const shareUrl = encodeURIComponent(canonical);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<base href="/">
<title>${esc(p.title)} | NickMastro.com</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canonical}">
<meta property="og:url" content="${canonical}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="NickMastro.com">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${ogImageFinal}">
<meta name="twitter:card" content="summary_large_image">
${fontsHead}
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<style>${css}${pageCss}</style>
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-MF4J9JS36G"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-MF4J9JS36G');</script>
</head>
<body>
${topBar}
<header class="mast"><div class="wrap">
  <a href="/" aria-label="NickMastro.com home"><img src="logo-wide.webp" alt="NickMastro.com, Mastro Talks" width="1200" height="337"></a>
  <p class="tag">Mount Vernon, NY news, straight talk, and whatever else is on my mind.</p>
</div></header>
${nav.replace(/href="#/g, 'href="/#')}

<main>
  <div class="crumbs wrap"><a href="/">← All stories</a> · <a href="/#latest">${esc(p.cat)}</a></div>
  <article class="story reader">
    ${art}
    <div class="in">
      <span class="flag">${esc(p.cat)}</span>
      <h1>${esc(p.title)}</h1>
      <div class="by" style="margin-bottom:16px">${by}</div>
      <p class="dek"><strong>${esc(p.dek)}</strong></p>
      ${(p.body || []).map(block).join('\n      ')}
      ${p.src ? `<p class="sample" style="margin-top:24px">${esc(p.src)}</p>` : ''}
      ${p.real ? '<p class="sample">Adapted from a post Nick shared on Facebook. The views expressed are his own.</p>' : ''}
      <div class="share" aria-label="Share this story">
        <a href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" target="_blank" rel="noopener">Share on Facebook</a>
        <a href="https://twitter.com/intent/tweet?text=${shareText}&amp;url=${shareUrl}" target="_blank" rel="noopener">Share on X</a>
        <a href="mailto:?subject=${shareText}&amp;body=${shareUrl}">Email</a>
      </div>
    </div>
  </article>

  <section class="wrap morestories">
    <h2>More stories</h2>
    <div class="grid">
      ${related.map((x) => `<a class="card" href="${urlOf(x)}"><div class="thumb">${thumb(x.art, P.indexOf(x))}</div><span class="flag">${esc(x.cat)}</span><h3>${esc(x.title)}</h3><p>${esc(x.dek)}</p><div class="by">${esc(x.date || '')} · ${x.min} min read</div><span class="more">Read more →</span></a>`).join('\n      ')}
    </div>
  </section>

  ${newsletter}
</main>

${footer.replace(/href="#/g, 'href="/#')}

<script>
{const d=new Date();
document.getElementById('today').textContent=d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'})+' · Mount Vernon edition';
document.getElementById('yr').textContent=d.getFullYear();
const nf=document.getElementById('nform'),nm=document.getElementById('nmsg');
nf.addEventListener('submit',async e=>{e.preventDefault();nm.textContent='Sending…';
  try{const r=await fetch('/api/form',{method:'POST',body:new FormData(nf),headers:{Accept:'application/json'}});const j=await r.json();nm.textContent=j.message||(r.ok?'Thanks, you are signed up.':'Sorry, that did not go through.');if(r.ok)nf.reset();}
  catch(_){nm.textContent='Sorry, that did not go through. Please try again.';}});}
</script>
</body>
</html>
`;
}

let n = 0;
P.forEach((p, i) => {
  const dir = path.join(SITE, urlOf(p));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), page(p, i));
  n++;
});

// Old article folders that no longer match an article are left alone on purpose (links may point there).
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(SITE, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${DOMAIN}/</loc><lastmod>${today}</lastmod><priority>1.0</priority></url>
${P.map((p) => { const d = Date.parse(p.date); return `  <url><loc>${DOMAIN}${urlOf(p)}</loc>${Number.isNaN(d) ? '' : `<lastmod>${new Date(d).toISOString().slice(0, 10)}</lastmod>`}<priority>0.8</priority></url>`; }).join('\n')}
</urlset>
`);
console.log(`Built ${n} article pages and sitemap.xml`);
