"use strict";

const PAGE_SIZE = 60;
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

const $ = (selector) => document.querySelector(selector);
const archive = $("#archive");
const insights = $("#insights");
const search = $("#search");
const dateFilter = $("#date-filter");
const bookFilter = $("#book-filter");
const sort = $("#sort");
const results = $("#posts");
const resultBar = $(".result-bar");
const empty = $("#empty");
const more = $("#load-more");
const filters = $("#filters");
const defaults = { view: "index", query: "", category: "", theme: "", date: "", book: "", sort: "newest" };
const state = { ...defaults, posts: [], visible: PAGE_SIZE };
const searchIndex = new Map();
let controlScope;
const colors = {
  "經文查考與解經": "sage",
  "教會生活與反思": "ochre",
  "福音、恩典與救恩": "blue",
  "品格、謙卑與成聖": "mauve",
  "苦難、安慰與盼望": "rose",
  "家庭、關係與日常": "terracotta",
  "個人見證與生命故事": "teal",
  "禱告與靈修": "indigo",
  "節期與其他": "olive",
};

function icon(name) {
  return `<svg class="icon" aria-hidden="true"><use href="assets/icons.svg#${name}"/></svg>`;
}

function escapeHtml(value) {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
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

function normalize(text) {
  return text.normalize("NFKC").toLocaleLowerCase("zh-Hant").replace(/\s+/g, "");
}

function indexPosts() {
  for (const post of state.posts) {
    const books = postBooks(post);
    const fields = [post.title, post.summary_zh, post.category, ...(post.tags || []),
      ...(post.scripture_refs || []), ...books];
    searchIndex.set(post, { books, text: fields.map(field => normalize(field || "")).join("\n") });
  }
}

function collection() {
  return state.view === "saved" ? state.posts.filter(post => saved.has(post.url)) : state.posts;
}

function filteredPosts() {
  const query = normalize(state.query);
  const posts = collection().filter(post => {
    if (state.category && post.category !== state.category) return false;
    if (state.date && !post.date.startsWith(state.date)) return false;
    if (state.theme && !post.tags?.includes(state.theme)) return false;
    const { books, text } = searchIndex.get(post);
    return (!state.book || books.includes(state.book)) && (!query || text.includes(query));
  });
  return posts.sort((a, b) => {
    if (state.sort === "oldest") return a.date.localeCompare(b.date);
    if (state.sort === "comments") return (b.comments || 0) - (a.comments || 0) || b.date.localeCompare(a.date);
    return b.date.localeCompare(a.date);
  });
}

function renderStats() {
  const categories = countBy(state.posts, post => post.category);
  const first = state.posts[0]?.date;
  const last = state.posts.at(-1)?.date;
  $("#stat-total").textContent = `${state.posts.length} 篇文章`;
  $("#stat-categories").textContent = `${categories.size} 個分類`;
  $("#stat-range").textContent = first ? `${first} – ${last}`.replaceAll("-", ".") : "—";
}

function renderControls() {
  const posts = collection();
  const categories = countBy(posts, post => post.category);
  const themes = countBy(posts.flatMap(post => post.tags), tag => tag);
  controlScope = state.view;
  dateFilter.length = bookFilter.length = 1;
  $("#theme-chips").previousElementSibling.hidden = !themes.size;
  const byCount = (a, b) => b[1] - a[1];
  $("#category-chips").innerHTML = [["", posts.length], ...[...categories].sort(byCount)]
    .map(([name, count]) => `<button type="button" data-category="${escapeHtml(name)}" class="${colors[name] || "sage"}">
      ${name ? '<span class="dot"></span>' : icon("grid")}${escapeHtml(name || (state.view === "saved" ? "全部收藏" : "全部文章"))}<small>${count}</small>
    </button>`).join("");
  $("#theme-chips").innerHTML = [...themes].sort(byCount).slice(0, 10)
    .map(([name, count]) => `<button type="button" data-theme="${escapeHtml(name)}" title="${count} 篇"># ${escapeHtml(name)}</button>`).join("");

  const years = countBy(posts, post => post.date.slice(0, 4));
  const months = countBy(posts, post => post.date.slice(0, 7));
  const books = bookCounts(posts);
  function group(select, label, values, counts) {
    const element = document.createElement("optgroup");
    element.label = label;
    for (const value of values) {
      if (!counts.has(value)) continue;
      const name = select === dateFilter ? dateLabel(value) : value;
      element.append(new Option(`${name}（${counts.get(value)} 篇）`, value));
    }
    if (element.childElementCount) select.append(element);
  }
  for (const year of [...years.keys()].reverse()) {
    const dates = [...months.keys()].filter(date => date.startsWith(year)).reverse();
    group(dateFilter, year + " 年", [year, ...dates], new Map([...years, ...months]));
  }
  group(bookFilter, "舊約", OLD_TESTAMENT, books);
  group(bookFilter, "新約", NEW_TESTAMENT, books);
  group(bookFilter, "書卷群組／主題", SCRIPTURE_GROUPS, books);
}

function dateLabel(date) {
  if (!date) return "全部時間";
  const [year, month] = date.split("-");
  return month ? `${year} 年 ${Number(month)} 月` : `${year} 年`;
}

function syncControls() {
  for (const key of ["category", "theme"]) {
    document.querySelectorAll(`#topics [data-${key}]`).forEach(button => {
      button.setAttribute("aria-pressed", button.dataset[key] === state[key]);
    });
  }
  if (search.value !== state.query) search.value = state.query;
  for (const [select, value, label] of [
    [dateFilter, state.date, dateLabel(state.date)],
    [bookFilter, state.book, state.book || "全部書卷"],
    [sort, state.sort, null],
  ]) {
    select.value = value;
    select.parentNode.querySelector("span").textContent = label || select.selectedOptions[0].textContent;
  }
  const active = Object.keys(defaults).filter(key => !["sort", "view"].includes(key) && state[key]);
  const chips = $("#active-filters");
  chips.hidden = !active.length;
  const labels = { date: dateLabel(state.date), query: `搜尋「${state.query}」`, theme: "#" + state.theme };
  chips.innerHTML = active.map(key => {
    const label = escapeHtml(labels[key] || state[key]);
    return `<button data-remove="${key}" aria-label="移除${label}"><span>${label}</span>${icon("close")}</button>`;
  }).join("") + '<button data-remove="all">清除篩選</button>';
}

function postCard(post) {
  const url = escapeHtml(post.url);
  const title = escapeHtml(post.title);
  const tags = (post.tags || []).map(tag =>
    `<button data-theme="${escapeHtml(tag)}">#${escapeHtml(tag)}</button>`).join("");
  const refs = (post.scripture_refs || []).map(ref => {
    const book = normalizeRef(ref);
    return `<button data-${book ? "book" : "query"}="${escapeHtml(book || ref)}"
      title="${book ? "篩選書卷" : "搜尋"}「${escapeHtml(book || ref)}」">${escapeHtml(ref)}</button>`;
  }).join("");
  return `<article class="post-card ${colors[post.category] || "sage"}">
    <div class="meta">
      <button class="badge" data-category="${escapeHtml(post.category)}">${escapeHtml(post.category)}</button>
      <time datetime="${post.date}">${post.date.replaceAll("-", ".")}</time>
      <button class="bookmark" data-save="${url}" aria-pressed="${saved.has(post.url)}" aria-label="收藏〈${title}〉" title="${saved.has(post.url) ? "取消收藏" : "加入收藏"}">${icon("bookmark")}</button>
    </div>
    <h3><a href="${url}" target="_blank" rel="noopener noreferrer">${title}</a></h3>
    <p class="summary">${escapeHtml(post.summary_zh)}</p>
    ${refs ? `<div class="refs">${icon("book")}<div>${refs}</div></div>` : ""}
    ${tags ? `<div class="tags">${tags}</div>` : ""}
    <div class="post-footer">
      <span>${icon("message")}${Number(post.comments || 0).toLocaleString("zh-Hant")} 則留言</span>
      <a href="${url}" target="_blank" rel="noopener noreferrer" aria-label="閱讀〈${title}〉原文（Facebook）">閱讀原文${icon("arrow")}</a>
    </div>
  </article>`;
}

function renderPosts(append = false) {
  const posts = filteredPosts();
  const start = append ? results.childElementCount : 0;
  if (!append) results.replaceChildren();
  results.insertAdjacentHTML("beforeend", posts.slice(start, state.visible).map(postCard).join(""));
  more.hidden = state.visible >= posts.length;
  more.textContent = `載入更多（尚有 ${Math.max(0, posts.length - state.visible)} 篇）`;
  $("#result-count").textContent = `${posts.length} 篇`;
  $("#apply").textContent = `查看 ${posts.length} 篇文章`;
  const favorites = state.view === "saved";
  $("#browser-title").textContent = favorites ? "我的收藏" : $("#active-filters").hidden ? "全部文章" : "篩選結果";
  $("#saved-note").hidden = !favorites;
  empty.hidden = !!posts.length;
  if (!posts.length) {
    const noSaved = favorites && !state.posts.some(post => saved.has(post.url));
    empty.querySelector("h3").textContent = noSaved ? "尚未收藏文章" : "找不到符合條件的文章";
    empty.querySelector("p").textContent = noSaved ? "點選文章上的書籤圖示，就能在這裡找到它。" : "請試試其他關鍵字，或放寬篩選條件。";
    empty.querySelector("button").textContent = noSaved ? "瀏覽全部文章" : "清除篩選";
    empty.querySelector("button").onclick = () => {
      update(noSaved ? defaults : { ...defaults, view: state.view });
      search.focus();
    };
  }
  if (append) results.children[start]?.querySelector("h3 a").focus();
}

// Navigation and filters are addressable, while saved URLs stay on this device.
function render() {
  const statsView = state.view === "insights";
  archive.hidden = statsView;
  insights.hidden = !statsView;
  for (const link of document.querySelectorAll("[data-view]")) {
    if (state.view === link.dataset.view) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (!statsView) {
    if (controlScope !== state.view) renderControls();
    syncControls();
    renderPosts();
  }
}

function update(changes, replace = false) {
  Object.assign(state, changes, { visible: PAGE_SIZE });
  const url = new URL(location.href);
  url.hash = "";
  for (const key of Object.keys(defaults)) {
    if (state[key] === defaults[key]) url.searchParams.delete(key);
    else url.searchParams.set(key, state[key]);
  }
  if (replace || url.href === location.href) history.replaceState(null, "", url);
  else history.pushState(null, "", url);
  render();
}

function restore() {
  const params = new URLSearchParams(location.search);
  Object.assign(state, defaults, {
    query: params.get("query") || "",
    visible: history.state?.visible || PAGE_SIZE,
  });
  if (["saved", "insights"].includes(params.get("view"))) state.view = params.get("view");
  if (controlScope !== state.view) renderControls();
  const posts = collection();
  if (posts.some(post => post.category === params.get("category"))) state.category = params.get("category");
  if (posts.some(post => post.tags.includes(params.get("theme")))) state.theme = params.get("theme");
  for (const [key, select] of [["book", bookFilter], ["date", dateFilter], ["sort", sort]]) {
    if ([...select.options].some(o => o.value === params.get(key))) state[key] = params.get(key);
  }
  render();
}

function focusResults() {
  resultBar.focus({ preventScroll: true });
  $(".toolbar").scrollIntoView({ block: "start" });
}

function explore(key, value) {
  update({ ...defaults, [key === "month" ? "date" : key]: value });
  focusResults();
}

function readSaved() {
  try {
    return new Set(JSON.parse(localStorage.getItem("savedPosts") || "[]"));
  } catch {
    return new Set();
  }
}
let saved = readSaved();
let toastTimer;
function updateCount() {
  if (controlScope === "saved") controlScope = null;
  const count = state.posts.filter(post => saved.has(post.url)).length;
  $("#saved-count").textContent = count;
  $("#saved-count").hidden = !count;
}

function toggleSaved(button) {
  const url = button.dataset.save;
  const adding = !saved.has(url);
  if (adding) saved.add(url);
  else saved.delete(url);
  let message = adding ? "已加入我的收藏" : "已取消收藏";
  try {
    localStorage.setItem("savedPosts", JSON.stringify([...saved]));
  } catch {
    message += "（瀏覽器無法儲存，僅本次有效）";
  }
  $("#toast").textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $("#toast").textContent = ""; }, 2200);
  updateCount();
  if (state.view === "saved") {
    const index = [...results.children].indexOf(button.closest("article"));
    restore();
    const next = results.children[index] || results.lastElementChild;
    (next?.querySelector(".bookmark") || empty.querySelector("button")).focus();
  } else {
    button.setAttribute("aria-pressed", adding);
    button.title = adding ? "取消收藏" : "加入收藏";
  }
}

function bookCounts(posts = state.posts) {
  const counts = new Map();
  for (const post of posts) {
    for (const book of searchIndex.get(post).books) counts.set(book, (counts.get(book) || 0) + 1);
  }
  return counts;
}

function setLayout(layout) {
  results.classList.toggle("list", layout === "list");
  document.querySelectorAll("[data-layout]").forEach(button => {
    button.setAttribute("aria-pressed", button.dataset.layout === layout);
  });
}

// Reuse the same controls in a mobile sheet and the desktop sidebar.
const compact = matchMedia("(max-width: 820px)");
function placeFilters() {
  if (compact.matches) {
    $("#filter-body").append($("#selects"), $("#topics"));
  } else {
    filters.close();
    $("#rail").append($("#topics"));
    $(".toolbar").append($("#selects"));
  }
}
placeFilters();
compact.addEventListener("change", placeFilters);
$("#open-filters").onclick = () => filters.showModal();
$("#apply").onclick = () => { filters.close(); focusResults(); };
$("#reset").onclick = () => update({ ...defaults, view: state.view }, true);
document.querySelectorAll("[data-about]").forEach(button => {
  button.onclick = () => $("#about").showModal();
});
document.querySelectorAll("dialog").forEach(dialog => {
  dialog.querySelector(".close").onclick = () => dialog.close();
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  };
});

document.querySelectorAll("[data-view]").forEach(link => {
  link.onclick = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    update({ ...defaults, view: link.dataset.view });
    $("#main").focus({ preventScroll: true });
  };
});

search.addEventListener("input", event => {
  if (!event.isComposing) update({ query: search.value }, true);
});
search.addEventListener("compositionend", () => update({ query: search.value }, true));
for (const [key, select] of [["date", dateFilter], ["book", bookFilter], ["sort", sort]]) {
  select.onchange = () => update({ [key]: select.value }, filters.open);
}

function filterClick(event) {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.save) return toggleSaved(button);
  for (const key of ["category", "theme", "book", "query"]) {
    const value = button.dataset[key];
    if (value === undefined) continue;
    update({ [key]: value === state[key] ? "" : value }, filters.open);
    if (event.currentTarget === results) focusResults();
    else if (!filters.open && resultBar.getBoundingClientRect().top < 0) {
      $(".toolbar").scrollIntoView();
    }
    break;
  }
}
$("#topics").onclick = results.onclick = filterClick;
$("#active-filters").onclick = event => {
  const key = event.target.closest("button")?.dataset.remove;
  if (!key) return;
  update(key === "all" ? { ...defaults, view: state.view } : { [key]: "" });
  search.focus();
};
more.onclick = () => {
  state.visible += PAGE_SIZE;
  history.replaceState({ visible: state.visible }, "");
  renderPosts(true);
};
$(".layout").onclick = event => {
  const layout = event.target.closest("button")?.dataset.layout;
  if (!layout) return;
  setLayout(layout);
  try { localStorage.setItem("layout", layout); } catch { /* Preferences are optional. */ }
};
try { if (localStorage.getItem("layout") === "list") setLayout("list"); } catch { /* Storage blocked. */ }

window.addEventListener("popstate", restore);
window.addEventListener("storage", event => {
  if (event.key === "savedPosts" || event.key === null) {
    saved = readSaved();
    updateCount();
    if (state.view === "saved") restore();
    else if (state.view === "index") renderPosts();
  }
});
window.addEventListener("keydown", event => {
  if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey ||
      event.target.matches("input, select") || $("dialog[open]") || archive.hidden) return;
  event.preventDefault();
  search.focus();
});
window.addEventListener("scroll", () => {
  $("#to-top").hidden = window.scrollY < 600;
}, { passive: true });
$("#to-top").onclick = event => {
  event.preventDefault();
  $(".brand").focus({ preventScroll: true });
  window.scrollTo(0, 0);
};
$("#retry").onclick = () => location.reload();

async function init() {
  const datasets = await Promise.allSettled(DATA_FILES.map(async file => {
    const response = await fetch(file);
    if (!response.ok) throw new Error(`${file} HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error(`${file} 資料格式不正確`);
    return data;
  }));

  const seen = new Set();
  const failed = [];
  for (const [index, dataset] of datasets.entries()) {
    if (dataset.status === "rejected") {
      failed.push(DATA_FILES[index].match(/\d{4}/)?.[0]);
      continue;
    }
    for (const post of dataset.value) {
      if (!post || !/^https?:\/\//i.test(post.url) || seen.has(post.url) ||
          !/^\d{4}-\d{2}-\d{2}$/.test(post.date)) continue;
      seen.add(post.url);
      state.posts.push({
        ...post,
        title: String(post.title ?? ""),
        summary_zh: String(post.summary_zh ?? ""),
        category: String(post.category || "未分類"),
        tags: Array.isArray(post.tags) ? [...new Set(post.tags.filter(Boolean).map(String))] : [],
        scripture_refs: Array.isArray(post.scripture_refs) ? post.scripture_refs.filter(Boolean).map(String) : [],
      });
    }
  }
  state.posts.sort((a, b) => a.date.localeCompare(b.date));
  if (failed.length) {
    $("#warning span").textContent = `${failed.join("、")} 年的文章資料載入失敗。`;
    $("#warning").hidden = false;
  }
  indexPosts();
  renderStats();
  controlScope = null;
  updateCount();
  if (state.posts.length) renderInsights();
  else insights.innerHTML = '<h2 id="insights-title">目前沒有可統計的文章</h2>';
  restore();
}

init();
