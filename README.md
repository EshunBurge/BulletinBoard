# Bulletin Board: website + PWA

    index.html, how-it-works.html, app.html, algorithm.html, faq.html, site/   marketing website (cork-board hero, five pages, live algorithm demo)
    app/                the installable app (PWA): app/index.html

No build step and no dependencies. Plain HTML, CSS and ES modules. The website's demo imports the app's real
ranking code (app/js/match.js), so the two can't drift apart.

## Run locally
    python3 -m http.server 8080     # http://localhost:8080  (site)  and  /app/  (app)
Service workers need http://localhost or https, not file://.

## Deploy (GitHub Pages)
Push this folder to a repo, then Settings > Pages > Deploy from branch > main / root. All paths are relative,
so it also works from a subfolder. After changing app files, bump VERSION in app/sw.js so installed copies update.

## The matching algorithm (app/js/match.js)
Score out of 100 = interests 28 + ambitions 14 + keywords 14 + schedule 16 + distance 16 + timing 4 + group 8,
plus "your history" between -6 and +6.
- Keywords: the student's interests, ambitions, headline and bio are expanded with synonyms into a weighted query,
  then scored against each listing's text with BM25 (k1 1.2, b .75, saturated to 0..1).
- Your history: pinned/applied/finished listings raise their interests, hidden listings lower them (capped at +-6).
- Diversity pass: for the first 12 results, near-ties are broken so type and organization don't repeat.
- Every part is returned in `m.parts`, and the app shows it under "How this score was worked out".

## Where listings come from
Built-in samples (fictional, labeled "Sample"), listings people post on their device, share links, and
JSON listing feeds (Settings > Listing feeds). A feed is an array, or {"name": "...", "opportunities": [...]},
of objects with: title, org, type (volunteer|internship|event|leadership), desc, interests[], careers[],
start/end (ISO) or slots[{day,part}], remote or place{name,address,lat,lng}, hours, spots, contact, requirements, deadline.
The feed host must allow cross-origin requests (CORS).

## Next step: accounts and shared listings
Data is local-first. For real logins and a shared listing board, replace app/js/store.js with a backend
(Supabase or Firebase work well) and point the feed loader at it.
