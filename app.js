"use strict";

const PAGE_SIZE = 60;
const TOP_THEMES = ["信心", "恩典", "順服", "大衛", "禱告", "謙卑", "悔改"];
// Add a future year by dropping data/posts-YYYY.json in and adding it here.
const DATA_FILES = ["data/posts-2025.json", "data/posts-2026.json"];

const OLD_TESTAMENT = [
  "創世記", "出埃及記", "利未記", "民數記", "申命記", "約書亞記", "士師記", "路得記",
  "撒母耳記上", "撒母耳記下", "列王紀上", "列王紀下", "歷代志上", "歷代志下",
  "以斯拉記", "尼希米記", "以斯帖記", "約伯記", "詩篇", "箴言", "傳道書", "雅歌",
  "以賽亞書", "耶利米書", "耶利米哀歌", "以西結書", "但以理書", "何西阿書",
  "約珥書", "阿摩司書", "俄巴底亞書", "約拿書", "彌迦書", "那鴻書", "哈巴谷書",
  "西番雅書", "哈該書", "撒迦利亞書", "瑪拉基書",
];
const NEW_TESTAMENT = [
  "馬太福音", "馬可福音", "路加福音", "約翰福音", "使徒行傳", "羅馬書",
  "哥林多前書", "哥林多後書", "加拉太書", "以弗所書", "腓立比書", "歌羅西書",
  "帖撒羅尼迦前書", "帖撒羅尼迦後書", "提摩太前書", "提摩太後書", "提多書",
  "腓利門書", "希伯來書", "雅各書", "彼得前書", "彼得後書", "約翰一書",
  "約翰二書", "約翰三書", "猶大書", "啟示錄",
];
const BOOK_ALIASES = { "哀歌": "耶利米哀歌" };
// Refs that name a grouping/theme rather than one book. Kept filterable as
// their own entries so they never inflate individual book counts.
const SCRIPTURE_GROUPS = ["摩西五經", "福音書", "哥林多前後書", "列王紀", "約翰書信", "十誡", "登山寶訓"];
const ALL_BOOKS = [...OLD_TESTAMENT, ...NEW_TESTAMENT].sort((a, b) => b.length - a.length);

function normalizeRef(ref) {
  const text = String(ref || "").trim();
  if (!text) return "";
  for (const book of ALL_BOOKS) {
    if (text.startsWith(book)) return book;
  }
  for (const group of SCRIPTURE_GROUPS) {
    if (text.startsWith(group)) return group;
  }
  for (const [alias, book] of Object.entries(BOOK_ALIASES)) {
    if (text.startsWith(alias)) return book;
  }
  return "";
}

function postBooks(post) {
  return [...new Set((post.scripture_refs || []).map(normalizeRef).filter(Boolean))];
}

const state = {
  posts: [],
  query: "",
  category: "",
  theme: "",
  year: "",
  month: "",
  book: "",
  sort: "newest",
  visible: PAGE_SIZE,
};

const els = {
  total: document.querySelector("#stat-total"),
  range: document.querySelector("#stat-range"),
  categories: document.querySelector("#stat-categories"),
  perDay: document.querySelector("#stat-per-day"),
  categoryBars: document.querySelector("#category-bars"),
  monthBars: document.querySelector("#month-bars"),
  monthNote: document.querySelector("#month-note"),
  topThemes: document.querySelector("#top-themes"),
  topBooks: document.querySelector("#top-books"),
  booksNote: document.querySelector("#books-note"),
  highlightDate: document.querySelector("#highlight-date"),
  highlightTitle: document.querySelector("#highlight-title"),
  highlightSummary: document.querySelector("#highlight-summary"),
  highlightLink: document.querySelector("#highlight-link"),
  search: document.querySelector("#search"),
  year: document.querySelector("#year-filter"),
  month: document.querySelector("#month-filter"),
  book: document.querySelector("#book-filter"),
  sort: document.querySelector("#sort"),
  clear: document.querySelector("#clear"),
  categoryChips: document.querySelector("#category-chips"),
  themeChips: document.querySelector("#theme-chips"),
  resultCount: document.querySelector("#result-count"),
  posts: document.querySelector("#posts"),
  empty: document.querySelector("#empty"),
  loadMore: document.querySelector("#load-more"),
};

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function countBy(items, keyFn) {
  const counts = new Map();
  for (const item of items) {
    const key = keyFn(item);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return counts;
}

function formatDate(date) {
  const [year, month, day] = date.split("-").map(Number);
  return `${year} 年 ${month} 月 ${day} 日`;
}

function searchableText(post) {
  return [
    post.title,
    post.summary_zh,
    post.category,
    ...(post.tags || []),
    ...(post.scripture_refs || []),
    ...postBooks(post),
  ].join(" ").toLocaleLowerCase("zh-Hant");
}

function filteredPosts() {
  const query = state.query.trim().toLocaleLowerCase("zh-Hant");
  const result = state.posts.filter((post) => {
    if (state.category && post.category !== state.category) return false;
    if (state.year && !post.date.startsWith(state.year)) return false;
    if (state.month && !post.date.startsWith(state.month)) return false;
    if (state.book && !postBooks(post).includes(state.book)) return false;
    if (state.theme && !(post.tags || []).includes(state.theme)) return false;
    if (query && !searchableText(post).includes(query)) return false;
    return true;
  });

  result.sort((a, b) => {
    if (state.sort === "oldest") return a.date.localeCompare(b.date);
    if (state.sort === "comments") return (b.comments || 0) - (a.comments || 0) || b.date.localeCompare(a.date);
    return b.date.localeCompare(a.date);
  });
  return result;
}

function setPressed(container, activeValue) {
  container.querySelectorAll("button[data-value]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.value === activeValue));
  });
}

function resetVisibleAndRender() {
  state.visible = PAGE_SIZE;
  renderPosts();
}

function bookCounts() {
  const counts = new Map();
  for (const post of state.posts) {
    for (const book of postBooks(post)) counts.set(book, (counts.get(book) || 0) + 1);
  }
  return counts;
}

function renderStats() {
  const dates = state.posts.map((post) => post.date).sort();
  const categories = new Set(state.posts.map((post) => post.category));
  const start = new Date(`${dates[0]}T00:00:00+08:00`);
  const end = new Date(`${dates.at(-1)}T00:00:00+08:00`);
  const days = Math.round((end - start) / 86400000) + 1;

  els.total.textContent = `${state.posts.length} 篇`;
  els.range.textContent = `${dates[0].replaceAll("-", "/")}–${dates.at(-1).replaceAll("-", "/")}`;
  els.categories.textContent = `${categories.size} 類`;
  els.perDay.textContent = `約 ${(state.posts.length / days).toFixed(1)} 篇／日`;
}

function renderInsights() {
  const categoryCounts = [...countBy(state.posts, (post) => post.category).entries()]
    .sort((a, b) => b[1] - a[1]);
  const maxCategory = Math.max(...categoryCounts.map(([, count]) => count));
  els.categoryBars.innerHTML = categoryCounts.map(([category, count]) => `
    <div class="bar-row">
      <span>${escapeHtml(category)}</span>
      <span class="bar-track" aria-hidden="true"><span class="bar-fill" style="display:block;width:${(count / maxCategory) * 100}%"></span></span>
      <span class="bar-count">${count}</span>
    </div>`).join("");

  const years = [...new Set(state.posts.map((post) => post.date.slice(0, 4)))].sort();
  const monthCounts = countBy(state.posts, (post) => post.date.slice(0, 7));
  const maxMonth = Math.max(...monthCounts.values());
  els.monthBars.innerHTML = years.map((year) => `
    <div class="month-year">
      <p class="month-year-label">${year} 年</p>
      <div class="month-bars-row">
        ${Array.from({ length: 12 }, (_, index) => {
          const month = String(index + 1).padStart(2, "0");
          const count = monthCounts.get(`${year}-${month}`) || 0;
          const height = Math.max(6, Math.round((count / maxMonth) * 96));
          return `<div class="month-item" title="${year} 年 ${index + 1} 月：${count} 篇">
            <span class="month-value">${count || ""}</span>
            <span class="month-column" style="height:${height}px" aria-hidden="true"></span>
            <span>${index + 1}月</span>
          </div>`;
        }).join("")}
      </div>
    </div>`).join("");
  const dates = state.posts.map((post) => post.date).sort();
  els.monthNote.textContent = `收錄範圍 ${formatDate(dates[0])} 至 ${formatDate(dates.at(-1))}；搜尋式蒐集，少數月份可能有遺漏。`;

  const tagCounts = new Map();
  for (const post of state.posts) {
    for (const tag of post.tags || []) tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
  }
  const topThemes = [...tagCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  els.topThemes.innerHTML = topThemes
    .map(([theme, count]) => `<span>${escapeHtml(theme)} ${count}</span>`)
    .join("");

  const counts = bookCounts();
  const topBooks = [...counts.entries()]
    .filter(([book]) => !SCRIPTURE_GROUPS.includes(book))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  els.topBooks.textContent = topBooks.map(([book, count]) => `${book} ${count}`).join(" · ");
  const withBook = state.posts.filter((post) => postBooks(post).some((b) => !SCRIPTURE_GROUPS.includes(b))).length;
  els.booksNote.textContent = `${withBook} 篇（${Math.round((withBook / state.posts.length) * 100)}%）帶有可辨識的書卷出處；可用下方「聖經書卷」篩選。`;

  const highlight = [...state.posts].sort((a, b) => (b.comments || 0) - (a.comments || 0))[0];
  if (highlight) {
    els.highlightDate.textContent = `${formatDate(highlight.date)} · ${Number(highlight.comments || 0).toLocaleString("zh-Hant")} 則留言`;
    els.highlightTitle.textContent = `〈${highlight.title}〉`;
    els.highlightSummary.textContent = highlight.summary_zh;
    els.highlightLink.href = highlight.url;
  }
}

function renderMonthOptions() {
  const months = [...new Set(state.posts.map((post) => post.date.slice(0, 7)))]
    .filter((month) => !state.year || month.startsWith(state.year))
    .sort();
  if (state.month && !months.includes(state.month)) state.month = "";
  els.month.innerHTML = `<option value="">全部月份</option>` + months.map((month) => {
    const count = state.posts.filter((post) => post.date.startsWith(month)).length;
    return `<option value="${month}"${month === state.month ? " selected" : ""}>${month.slice(0, 4)} 年 ${Number(month.slice(5))} 月（${count} 篇）</option>`;
  }).join("");
  els.month.value = state.month;
}

function renderControls() {
  const categoryCounts = [...countBy(state.posts, (post) => post.category).entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-Hant"));
  els.categoryChips.innerHTML = [
    `<button class="chip" type="button" data-value="" aria-pressed="true">全部<small>${state.posts.length}</small></button>`,
    ...categoryCounts.map(([category, count]) =>
      `<button class="chip" type="button" data-value="${escapeHtml(category)}" aria-pressed="false">${escapeHtml(category)}<small>${count}</small></button>`),
  ].join("");

  const tagCounts = new Map();
  for (const post of state.posts) {
    for (const tag of post.tags || []) tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
  }
  els.themeChips.innerHTML = TOP_THEMES.map((theme) =>
    `<button class="chip" type="button" data-value="${escapeHtml(theme)}" aria-pressed="false">${escapeHtml(theme)}<small>${tagCounts.get(theme) || 0}</small></button>`)
    .join("");

  const years = [...new Set(state.posts.map((post) => post.date.slice(0, 4)))].sort();
  els.year.innerHTML = `<option value="">全部年份（${state.posts.length} 篇）</option>` + years.map((year) => {
    const count = state.posts.filter((post) => post.date.startsWith(year)).length;
    return `<option value="${year}">${year} 年（${count} 篇）</option>`;
  }).join("");

  const counts = bookCounts();
  const group = (label, books) => {
    const present = books.filter((book) => counts.has(book));
    if (!present.length) return "";
    return `<optgroup label="${label}">` + present.map((book) =>
      `<option value="${escapeHtml(book)}">${escapeHtml(book)}（${counts.get(book)} 篇）</option>`).join("") + `</optgroup>`;
  };
  els.book.innerHTML = `<option value="">全部書卷</option>`
    + group("舊約", OLD_TESTAMENT)
    + group("新約", NEW_TESTAMENT)
    + group("書卷群組／主題", SCRIPTURE_GROUPS);

  renderMonthOptions();
}

function postCard(post) {
  const tags = (post.tags || []).map((tag) =>
    `<button class="tag tag-button" type="button" data-search="${escapeHtml(tag)}" title="搜尋「${escapeHtml(tag)}」">#${escapeHtml(tag)}</button>`).join("");
  const scriptures = (post.scripture_refs || []).map((ref) => {
    const book = normalizeRef(ref);
    return book
      ? `<button class="scripture scripture-button" type="button" data-book="${escapeHtml(book)}" title="篩選「${escapeHtml(book)}」">${escapeHtml(ref)}</button>`
      : `<button class="scripture scripture-button" type="button" data-search="${escapeHtml(ref)}" title="搜尋「${escapeHtml(ref)}」">${escapeHtml(ref)}</button>`;
  }).join("");

  return `<article class="post-card">
    <div class="post-meta">
      <time datetime="${escapeHtml(post.date)}">${formatDate(post.date)}</time>
      <span class="category-badge">${escapeHtml(post.category)}</span>
    </div>
    <h3 class="post-title">${escapeHtml(post.title)}</h3>
    <p class="post-summary">${escapeHtml(post.summary_zh)}</p>
    ${(tags || scriptures) ? `<div class="post-details">${scriptures}${tags}</div>` : ""}
    <div class="post-footer">
      <span class="comments">💬 ${Number(post.comments || 0).toLocaleString("zh-Hant")} 則留言</span>
      <a class="read-link" href="${escapeHtml(post.url)}" target="_blank" rel="noopener noreferrer">閱讀原文 ↗</a>
    </div>
  </article>`;
}

function renderPosts() {
  const posts = filteredPosts();
  const visiblePosts = posts.slice(0, state.visible);
  els.posts.innerHTML = visiblePosts.map(postCard).join("");
  els.empty.hidden = posts.length !== 0;
  els.loadMore.hidden = state.visible >= posts.length;
  els.loadMore.textContent = `載入更多（尚有 ${Math.max(0, posts.length - state.visible)} 篇）`;
  els.resultCount.textContent = posts.length === state.posts.length
    ? `共 ${posts.length} 篇，目前顯示 ${visiblePosts.length} 篇。`
    : `找到 ${posts.length} 篇，目前顯示 ${visiblePosts.length} 篇。`;
}

function clearFilters() {
  state.query = "";
  state.category = "";
  state.theme = "";
  state.year = "";
  state.month = "";
  state.book = "";
  state.sort = "newest";
  els.search.value = "";
  els.year.value = "";
  els.book.value = "";
  els.sort.value = "newest";
  renderMonthOptions();
  setPressed(els.categoryChips, "");
  setPressed(els.themeChips, "");
  resetVisibleAndRender();
}

els.search.addEventListener("input", (event) => {
  state.query = event.target.value;
  resetVisibleAndRender();
});
els.year.addEventListener("change", (event) => {
  state.year = event.target.value;
  renderMonthOptions();
  resetVisibleAndRender();
});
els.month.addEventListener("change", (event) => {
  state.month = event.target.value;
  resetVisibleAndRender();
});
els.book.addEventListener("change", (event) => {
  state.book = event.target.value;
  resetVisibleAndRender();
});
els.sort.addEventListener("change", (event) => {
  state.sort = event.target.value;
  resetVisibleAndRender();
});
els.clear.addEventListener("click", clearFilters);
els.loadMore.addEventListener("click", () => {
  state.visible += PAGE_SIZE;
  renderPosts();
});
els.categoryChips.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-value]");
  if (!button) return;
  state.category = button.dataset.value;
  setPressed(els.categoryChips, state.category);
  resetVisibleAndRender();
});
els.themeChips.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-value]");
  if (!button) return;
  state.theme = state.theme === button.dataset.value ? "" : button.dataset.value;
  setPressed(els.themeChips, state.theme);
  resetVisibleAndRender();
});
els.posts.addEventListener("click", (event) => {
  const bookButton = event.target.closest("button[data-book]");
  if (bookButton) {
    state.book = bookButton.dataset.book;
    els.book.value = state.book;
    resetVisibleAndRender();
    document.querySelector("#browser-title").scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  const button = event.target.closest("button[data-search]");
  if (!button) return;
  state.query = button.dataset.search;
  els.search.value = state.query;
  resetVisibleAndRender();
  document.querySelector("#browser-title").scrollIntoView({ behavior: "smooth", block: "start" });
});

async function init() {
  try {
    const datasets = await Promise.all(DATA_FILES.map(async (file) => {
      const response = await fetch(file);
      if (!response.ok) throw new Error(`${file} HTTP ${response.status}`);
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error(`${file} 資料格式不正確`);
      return data;
    }));
    const seen = new Set();
    state.posts = datasets.flat().filter((post) => {
      if (!post || !post.url || seen.has(post.url)) return false;
      seen.add(post.url);
      return true;
    }).sort((a, b) => a.date.localeCompare(b.date));
    renderStats();
    renderInsights();
    renderControls();
    renderPosts();
  } catch (error) {
    console.error(error);
    els.resultCount.textContent = "文章資料載入失敗。請透過本機伺服器或 Vercel 預覽，不要直接開啟 index.html 檔案。";
    els.empty.hidden = false;
    els.empty.textContent = `目前無法載入 ${DATA_FILES.join("、")}。`;
  }
}

init();
