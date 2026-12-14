# 林煜智寫作索引

Dependency-free static site indexing 林煜智's 2026 Facebook writing on Christianity, the Bible, and church. Summaries and links only — no full post text, no author photos, no donation links.

This is an unofficial, volunteer reader-made index and does not represent the author. Whether to publish any support/donation channel is the author's decision. If the author or a rights holder considers this site inappropriate, contact the maintainer via https://www.facebook.com/investmentgeek and it will be revised or taken down promptly.

## Structure

- `index.html` — page structure and Traditional Chinese copy
- `styles.css` — warm, book-like responsive design (no external fonts/CDNs/images)
- `app.js` — search, category/month/theme filters, sorting, insights, 60-at-a-time rendering
- `data/posts-2026.json` — 637 posts, 2026-01-01 to 2026-12-13

## Preview locally

The page fetches `data/posts-2026.json`, so serve it over HTTP rather than opening the file directly:

```bash
cd site
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy

No build step. On Vercel, import the repo and use the repository root (or this `site/` folder if it is nested) as the Root Directory with Framework Preset = Other.

## Updating

Replace `data/posts-2026.json` with a newer export using the same fields (`date`, `title`, `summary_zh`, `category`, `tags`, `scripture_refs`, `url`, `comments`). Header stats, category/month counts, and theme counts are computed from the data at load.

Data note: collection was search-based (updated 2026-12-14) and may miss a small number of non-indexed posts. Comment counts are a snapshot.
