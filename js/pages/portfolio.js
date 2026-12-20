/**
 * Portfolio Page Controller
 *
 * Loads portfolio entries from JSON, provides multi-category filtering and
 * keyword search with shareable URLs, and attaches graceful SVG fallback
 * frames whenever local placeholder image or video files are absent.
 */

import { SITE_CONFIG } from "../config.js";
import { escapeHtml, formatMonthYear } from "../utils/formatters.js";
import {
  matchesSearchQuery,
  parseUrlFilterState,
  syncUrlFilterState
} from "../utils/url-state.js";
import { CategoryFilter } from "../components/category-filter.js";
import { ExpandableSearch } from "../components/expandable-search.js";
import { initSiteShell } from "../components/site-shell.js";

const PLACEHOLDER_ICON_SVG = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="16" rx="2"></rect>
    <circle cx="8.5" cy="9.5" r="1.5"></circle>
    <path d="M21 15l-4.5-4.5L7 20"></path>
  </svg>
`;

const VIDEO_ICON_SVG = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="2.5" y="5" width="14" height="14" rx="2"></rect>
    <path d="M16.5 10l5-3v10l-5-3z"></path>
  </svg>
`;

/**
 * Builds media markup for an individual portfolio item.
 *
 * @param {Object} item
 * @returns {string}
 */
function buildMediaMarkup(item) {
  const src = escapeHtml(item.source);
  const title = escapeHtml(item.title);

  switch (item.type) {
    case "image":
      return `<img src="${src}" alt="${title}" class="media-content" loading="lazy">`;
    case "video":
      return `<video controls preload="metadata" class="media-content" aria-label="${title}"><source src="${src}" type="video/mp4"></video>`;
    case "youtube":
      return `<div class="video-responsive"><iframe src="${src}" title="${title}" allowfullscreen loading="lazy"></iframe></div>`;
    case "pdf":
      return `
        <div class="media-callout">
          <span>PDF Document</span>
          <a href="${src}" target="_blank" rel="noopener noreferrer" class="callout-btn">View</a>
        </div>
      `;
    case "website": {
      const isExternal = /^https?:\/\//i.test(item.source || "");
      const linkAttrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : "";
      return `
        <div class="media-callout">
          <span>Webpage</span>
          <a href="${src}"${linkAttrs} class="callout-btn">View</a>
        </div>
      `;
    }
    default:
      return "";
  }
}

/**
 * Replaces a failed `<img>` or `<video>` node with a clean branded placeholder
 * so missing local media assets never show broken browser icons.
 *
 * @param {HTMLElement} mediaElement
 * @param {"image"|"video"} kind
 */
function swapToPlaceholder(mediaElement, kind) {
  const mediaContainer = mediaElement.closest(".portfolio-media");
  if (!mediaContainer || mediaContainer.dataset.fallbackApplied === "true") {
    return;
  }
  mediaContainer.dataset.fallbackApplied = "true";

  const icon = kind === "video" ? VIDEO_ICON_SVG : PLACEHOLDER_ICON_SVG;
  const label = kind === "video" ? "Video preview unavailable" : "Image preview unavailable";

  mediaContainer.innerHTML = `
    <div class="media-placeholder" role="img" aria-label="${label}">
      ${icon}
      <span>${label}</span>
    </div>
  `;
}

/**
 * Binds error handlers to rendered images and video `<source>` elements.
 *
 * @param {HTMLElement} container
 */
function attachMediaFallbacks(container) {
  container.querySelectorAll("img.media-content").forEach((img) => {
    img.addEventListener("error", () => swapToPlaceholder(img, "image"), { once: true });
    if (img.complete && img.naturalWidth === 0) {
      swapToPlaceholder(img, "image");
    }
  });

  container.querySelectorAll("video.media-content").forEach((video) => {
    video.addEventListener("error", () => swapToPlaceholder(video, "video"), { once: true });
    video.querySelectorAll("source").forEach((source) => {
      source.addEventListener("error", () => swapToPlaceholder(video, "video"), { once: true });
    });
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  initSiteShell();

  const portfolioContainer = document.getElementById("portfolio-container");
  const filterContainer = document.getElementById("filter-container");
  const DESCRIPTION_CLAMP_THRESHOLD = 110;

  let portfolioData = [];
  let selectedCategories = [];
  let searchQuery = "";

  /**
   * Returns true when an item passes the active category filters and query.
   *
   * @param {Object} item
   * @returns {boolean}
   */
  function isItemVisible(item) {
    const matchesCategory =
      selectedCategories.length === 0 ||
      item.category.some((cat) => selectedCategories.includes(cat));
    return (
      matchesCategory &&
      matchesSearchQuery(searchQuery, [
        item.title,
        item.description,
        item.category.join(" "),
        formatMonthYear(item.month, item.year)
      ])
    );
  }

  /**
   * Mirrors the active filters into the URL and re-renders the grid.
   */
  function applyFilters() {
    syncUrlFilterState({ categories: selectedCategories, query: searchQuery });
    renderPortfolioItems();
  }

  /**
   * Renders portfolio cards matching the active filters and search query.
   */
  function renderPortfolioItems() {
    const filtered = portfolioData.filter(isItemVisible);

    if (filtered.length === 0) {
      portfolioContainer.innerHTML = `
        <p class="status-message error">No items match your filters or search.</p>
      `;
      return;
    }

    portfolioContainer.innerHTML = filtered
      .map((item, idx) => {
        const isPrimary = item.category.some(
          (cat) => cat.toLowerCase() === "academic"
        );
        const boxClass = isPrimary ? "box--blue" : "box--green";
        const tags = item.category
          .map((cat) => `<span class="tag">${escapeHtml(cat)}</span>`)
          .join("");
        const formattedDate = formatMonthYear(item.month, item.year);
        const descriptionText = item.description || "";
        const isLong = descriptionText.length > DESCRIPTION_CLAMP_THRESHOLD;
        const descId = `portfolio-desc-${idx}`;

        return `
          <article class="portfolio-card card ${boxClass}" role="listitem">
            <div class="portfolio-media">
              ${buildMediaMarkup(item)}
            </div>
            <div class="portfolio-header">
              <h2>${escapeHtml(item.title)}</h2>
              <div class="meta-row">
                <div class="tags-group">${tags}</div>
                <span class="date-text">${escapeHtml(formattedDate)}</span>
              </div>
            </div>
            <div class="portfolio-body">
              <p class="prose${isLong ? " is-clamped" : ""}" id="${descId}">${escapeHtml(descriptionText)}</p>
              ${
                isLong
                  ? `<button type="button" class="read-more-btn" aria-expanded="false" aria-controls="${descId}">Read more</button>`
                  : ""
              }
            </div>
          </article>
        `;
      })
      .join("");

    attachMediaFallbacks(portfolioContainer);
  }

  // Toggle clamped descriptions without re-rendering cards
  portfolioContainer.addEventListener("click", (event) => {
    const btn = event.target.closest("button.read-more-btn");
    if (!btn) {
      return;
    }
    const targetId = btn.getAttribute("aria-controls");
    const desc = targetId ? document.getElementById(targetId) : null;
    if (!desc) {
      return;
    }
    const isExpanded = btn.getAttribute("aria-expanded") === "true";
    desc.classList.toggle("is-clamped", isExpanded);
    btn.setAttribute("aria-expanded", String(!isExpanded));
    btn.textContent = isExpanded ? "Read more" : "Show less";
  });

  try {
    const response = await fetch(SITE_CONFIG.DATA_PATHS.portfolio);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const rawItems = await response.json();

    portfolioData = rawItems.sort((a, b) =>
      b.year !== a.year ? b.year - a.year : b.month - a.month
    );

    const uniqueCategories = [
      ...new Set(portfolioData.flatMap((item) => item.category))
    ].sort();

    const initialState = parseUrlFilterState(uniqueCategories);
    selectedCategories = initialState.categories;
    searchQuery = initialState.query;

    new CategoryFilter({
      container: filterContainer,
      categories: uniqueCategories,
      initialSelected: selectedCategories,
      onFilterChange: (selected) => {
        selectedCategories = selected;
        applyFilters();
      }
    });

    new ExpandableSearch({
      container: document.getElementById("search-container"),
      label: "Search portfolio",
      initialQuery: searchQuery,
      onSearchChange: (query) => {
        searchQuery = query;
        applyFilters();
      }
    });

    renderPortfolioItems();
  } catch {
    portfolioContainer.innerHTML = `
      <p class="status-message error">Unable to load portfolio.</p>
    `;
  }
});
