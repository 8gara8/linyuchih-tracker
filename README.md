# 林煜智寫作索引

Dependency-free static site indexing 林煜智's Facebook writing on Christianity, the Bible, and church. Summaries and links only — no full post text, no author photos, no donation links.

This is an unofficial, volunteer index made by Evangent and does not represent the author. Whether to publish any support/donation channel is the author's decision. If the author or a rights holder considers this site inappropriate, contact Evangent via https://www.facebook.com/profile.php?id=61577521651629 and it will be revised or taken down promptly.

## Reading and sharing

- Press `/` to search. Text search ignores whitespace and normalizes full-width punctuation. A tag selects that exact topic, and a scripture reference selects its book when recognized.
- Filters, sorting and the active view are included in the URL. The statistics view (`?view=insights`) links straight to filtered articles.
- Bookmarks and the grid/list preference live in browser local storage. A link to `?view=saved` shows each visitor their own bookmarks. Clearing site storage removes them.

## Structure

- `index.html` — page structure and Traditional Chinese copy
- `styles.css` — warm, book-like responsive design (no external fonts/CDNs/images)
- `assets/` — local SVG rendition of the supplied Evangent mark, interface icons and an original AI-generated landscape illustration
- `insights.js` and `insights.css` — interactive archive statistics
- `app.js` — search, year/month/category/Bible-book/theme filters, sorting, bookmarks, 60-at-a-time rendering. Bible-book filtering normalizes each `scripture_refs` entry to its book by longest canonical-book prefix match (66 books, 舊約/新約 grouped in canonical order with counts). Grouping refs that don't name one book （摩西五經， 福音書， 哥林多前後書， bare 列王紀， 十誡， 登山寶訓） are listed separately under 書卷群組／主題 and do not inflate individual book counts.
- `data/posts-2025.json` — 2025 collection pending (empty placeholder; discovery hit a search rate limit on 2026-12-14)
- `data/posts-2026.json` — 637 posts, 2026-01-01 to 2026-12-13

## Preview locally

The page fetches the year files listed in `DATA_FILES` in `app.js` (`data/posts-2025.json`, `data/posts-2026.json`), so serve it over HTTP rather than opening the file directly:

```bash
# From the directory containing index.html
python3 -m http.server 3000
# open http://localhost:3000
```

## Deploy

No build step. On Vercel, import the repo and use the repository root (or this `site/` folder if it is nested) as the Root Directory with Framework Preset = Other.

## Updating

Replace or add `data/posts-YYYY.json` files (register new years in `DATA_FILES` in `app.js`) using newer exports using the same fields (`date`, `title`, `summary_zh`, `category`, `tags`, `scripture_refs`, `url`, `comments`). Header stats, category/month counts, and popular topics are computed from the data at load. Keep the collection date in the About dialog in `index.html` in sync with exports. If one year fails to load, the other years remain searchable and a warning identifies the missing year.

Data note: collection was search-based (updated 2026-12-14) and may miss a small number of non-indexed posts. Comment counts are a snapshot.
