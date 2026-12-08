# NickMastro.com

Static site served by the Cloudflare Worker `nickmastro` (auto-deploys from `main`).

## Articles

- The home page (`site/index.html`) shows short summaries. Every story links to its own full page.
- The articles themselves are the `const P=[ ... ]` list near the bottom of `site/index.html`.
- After adding or editing an article there, run `node build/build-pages.mjs`. It writes one page per
  article to `site/<id>/index.html` (the police contract story stays at `/police-contract/`) and refreshes
  `site/sitemap.xml`. Commit everything in `site/`.
- Old links like `nickmastro.com/#captains` automatically forward to the story's page.
