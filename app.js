"use strict";

const PAGE_SIZE = 60;
const TOP_THEMES = ["信心", "恩典", "順服", "大衛", "禱告", "謙卑", "悔改"];

const state = {
  posts: [],
  query: "",
  category: "",
  theme: "",
  month: "",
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
  topThemes: document.querySelector("#top-themes"),
  search: document.querySelector("#search"),
  month: document.querySelector("#month-filter"),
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
  ].join(" ").toLocaleLowerCase("zh-Hant");
}

function filteredPosts() {
  const query = state.query.trim().toLocaleLowerCase("zh-Hant");
  const result = state.posts.filter((post) => {
    if (state.category && post.category !== state.category) return false;
    if (state.month && !post.date.startsWith(state.month)) return false;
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

function renderStats() {
  const dates = state.posts.map((post) => post.date).sort();
  const categories = new Set(state.posts.map((post) => post.category));
  const start = new Date(`${dates[0]}T00:00:00+08:00`);
  const end = new Date(`${dates.at(-1)}T00:00:00+08:00`);
  const days = Math.round((end - start) / 86400000) + 1;

  els.total.textContent = `${state.posts.length} 篇`;
  els.range.textContent = `${dates[0].replaceAll("-", "/")}–${dates.at(-1).slice(5).replace("-", "/")}`;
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

  const monthCounts = countBy(state.posts, (post) => post.date.slice(0, 7));
  const maxMonth = Math.max(...monthCounts.values());
  els.monthBars.innerHTML = Array.from({ length: 12 }, (_, index) => {
    const month = String(index + 1).padStart(2, "0");
    const count = monthCounts.get(`2026-${month}`) || 0;
    const height = Math.max(8, Math.round((count / maxMonth) * 118));
    return `<div class="month-item" title="2026 年 ${index + 1} 月：${count} 篇">
      <span class="month-value">${count}</span>
      <span class="month-column" style="height:${height}px" aria-hidden="true"></span>
      <span>${index + 1}月</span>
    </div>`;
  }).join("");

  const tagCounts = new Map();
  for (const post of state.posts) {
    for (const tag of post.tags || []) tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
  }
  els.topThemes.innerHTML = TOP_THEMES
    .map((theme) => `<span>${escapeHtml(theme)} ${tagCounts.get(theme) || 0}</span>`)
    .join("");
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

  const months = [...new Set(state.posts.map((post) => post.date.slice(0, 7)))].sort();
  els.month.innerHTML = `<option value="">全部月份</option>` + months.map((month) => {
    const count = state.posts.filter((post) => post.date.startsWith(month)).length;
    return `<option value="${month}">2026 年 ${Number(month.slice(5))} 月（${count} 篇）</option>`;
  }).join("");
}

function postCard(post) {
  const tags = (post.tags || []).map((tag) =>
    `<button class="tag tag-button" type="button" data-search="${escapeHtml(tag)}" title="搜尋「${escapeHtml(tag)}」">#${escapeHtml(tag)}</button>`).join("");
  const scriptures = (post.scripture_refs || []).map((ref) =>
    `<button class="scripture scripture-button" type="button" data-search="${escapeHtml(ref)}" title="搜尋「${escapeHtml(ref)}」">${escapeHtml(ref)}</button>`).join("");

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
  state.month = "";
  state.sort = "newest";
  els.search.value = "";
  els.month.value = "";
  els.sort.value = "newest";
  setPressed(els.categoryChips, "");
  setPressed(els.themeChips, "");
  resetVisibleAndRender();
}

els.search.addEventListener("input", (event) => {
  state.query = event.target.value;
  resetVisibleAndRender();
});
els.month.addEventListener("change", (event) => {
  state.month = event.target.value;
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
  const button = event.target.closest("button[data-search]");
  if (!button) return;
  state.query = button.dataset.search;
  els.search.value = state.query;
  resetVisibleAndRender();
  document.querySelector("#browser-title").scrollIntoView({ behavior: "smooth", block: "start" });
});

async function init() {
  try {
    const response = await fetch("data/posts-2026.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error("資料格式不正確");
    state.posts = data;
    renderStats();
    renderInsights();
    renderControls();
    renderPosts();
  } catch (error) {
    console.error(error);
    els.resultCount.textContent = "文章資料載入失敗。請透過本機伺服器或 Vercel 預覽，不要直接開啟 index.html 檔案。";
    els.empty.hidden = false;
    els.empty.textContent = "目前無法載入 data/posts-2026.json。";
  }
}

init();
