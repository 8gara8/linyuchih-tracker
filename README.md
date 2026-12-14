# 林煜智寫作索引

Dependency-free static site indexing 林煜智's 2026 Facebook writing on Christianity, the Bible, and church. Summaries and links only — no full post text, no author photos, no donation links.

This is an unofficial, volunteer index made by Evangent and does not represent the author. Whether to publish any support/donation channel is the author's decision. If the author or a rights holder considers this site inappropriate, contact Evangent via https://www.facebook.com/profile.php?id=61577521651629 and it will be revised or taken down promptly.

## Structure

- `index.html` — page structure and Traditional Chinese copy
- `styles.css` — warm, book-like responsive design (no external fonts/CDNs/images)
- `app.js` — search, year/month/category/Bible-book/theme filters, sorting, insights, 60-at-a-time rendering. Bible-book filtering normalizes each `scripture_refs` entry to its book by longest canonical-book prefix match (66 books, 舊約/新約 grouped in canonical order with counts). Grouping refs that don't name one book （摩西五經， 福音書， 哥林多前後書， bare 列王紀， 十誡， 登山寶訓） are listed separately under 書卷群組／主題 and do not inflate individual book counts.
- `data/posts-2025.json` — 2025 collection pending (empty placeholder; discovery hit a search rate limit on 2026-12-14)
- `data/posts-2026.json` — 637 posts, 2026-01-01 to 2026-12-13

## Preview locally

The page fetches the year files listed in `DATA_FILES` in `app.js` (`data/posts-2025.json`, `data/posts-2026.json`), so serve it over HTTP rather than opening the file directly:

```bash
cd site
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy

No build step. On Vercel, import the repo and use the repository root (or this `site/` folder if it is nested) as the Root Directory with Framework Preset = Other.

## Updating

Replace or add `data/posts-YYYY.json` files (register new years in `DATA_FILES` in `app.js`) using newer exports using the same fields (`date`, `title`, `summary_zh`, `category`, `tags`, `scripture_refs`, `url`, `comments`). Header stats, category/month counts, and theme counts are computed from the data at load.

Data note: collection was search-based (updated 2026-12-14) and may miss a small number of non-indexed posts. Comment counts are a snapshot.
