"use strict";

function renderInsights() {
  const root = document.getElementById("insights");
  const posts = state.posts;
  const dates = posts.map(post => post.date).sort();
  const days = (Date.parse(dates.at(-1)) - Date.parse(dates[0])) / 86400000 + 1;
  const byCount = (a, b) => b[1] - a[1];
  const categories = [...countBy(posts, post => post.category)].sort(byCount);
  const months = countBy(posts, post => post.date.slice(0, 7));
  const years = [...new Set(dates.map(date => date.slice(0, 4)))].reverse();
  const maxMonth = Math.max(...months.values());
  const tags = posts.flatMap(post => [...new Set(post.tags || [])]);
  const themes = [...countBy(tags, tag => tag)].sort(byCount).slice(0, 8);
  const books = [...bookCounts()].filter(([book]) => !SCRIPTURE_GROUPS.includes(book))
    .sort(byCount).slice(0, 6);
  const cited = posts.filter(post => postBooks(post).some(book => !SCRIPTURE_GROUPS.includes(book))).length;
  const highlight = posts.reduce((best, post) =>
    Number(post.comments || 0) > Number(best.comments || 0) ? post : best);

  function monthChart(year) {
    const bars = Array.from({ length: 12 }, (_, i) => {
      const key = year + "-" + String(i + 1).padStart(2, "0");
      const count = months.get(key) || 0;
      return `<button type="button" data-filter="month" data-value="${escapeHtml(key)}"
          aria-label="${escapeHtml(year)} 年 ${i + 1} 月，${count} 篇" ${count ? "" : "disabled"}>
          <strong>${count}</strong>
          <span class="column" style="--ratio:${count / maxMonth}" aria-hidden="true"></span>
          <span>${i + 1}月</span>
        </button>`;
    });
    return `<div class="year-chart">
        <h4>${escapeHtml(year)} 年</h4>
        <div class="month-chart">${bars.join("")}</div>
      </div>`;
  }

  function topics(title, filter, items) {
    if (!items.length) return "";
    return `<h3>${title}</h3>
      <div class="topics">
        ${items.map(([name, count]) => `<button type="button" data-filter="${filter}" data-value="${escapeHtml(name)}">
          ${escapeHtml(name)} <strong>${count}</strong>
        </button>`).join("")}
      </div>`;
  }

  root.innerHTML = `
    <h2 id="insights-title" tabindex="-1">主題一覽</h2>
    <p class="guide">選取分類、月份、主題或書卷，即可瀏覽相關文章。</p>
    <div class="insight-grid">
      <article>
        <h3>分類分布</h3>
        <div class="category-chart">
          ${categories.map(([category, count]) => `<button type="button" data-filter="category" data-value="${escapeHtml(category)}">
            <span>${escapeHtml(category)}</span>
            <span class="track" aria-hidden="true"><span style="width:${count / categories[0][1] * 100}%"></span></span>
            <strong>${count}</strong>
          </button>`).join("")}
        </div>
      </article>
      <article>
        <h3>每月篇數</h3>
        ${years.map(monthChart).join("")}
        <p class="note">${formatDate(dates[0])} 至 ${formatDate(dates.at(-1))}，共收錄 ${posts.length} 篇，平均每天約 ${(posts.length / days).toFixed(1)} 篇。</p>
      </article>
      <article>
        ${topics("常談主題", "theme", themes)}
        ${topics("常引書卷", "book", books)}
        <p class="note">共 ${cited} 篇（${Math.round(cited / posts.length * 100)}%）標有可辨識的聖經書卷。</p>
      </article>
      <article class="highlight">
        <h3>最多留言的一篇</h3>
        <p class="note">${formatDate(highlight.date)} · ${Number(highlight.comments || 0).toLocaleString("zh-Hant")} 則留言</p>
        <h4>${escapeHtml(highlight.title)}</h4>
        <p>${escapeHtml(highlight.summary_zh)}</p>
        <a href="${escapeHtml(highlight.url)}" target="_blank" rel="noopener noreferrer">在 Facebook 閱讀原文 ↗</a>
      </article>
    </div>`;
  root.onclick = event => {
    const button = event.target.closest("button[data-filter]");
    if (button) explore(button.dataset.filter, button.dataset.value);
  };
}
