/**
 * Reading List Sub-Site Controller
 *
 * Reads `books.csv` preserving exact row order, separates General Reading
 * (Fiction & Nonfiction, green cards) from Academic Books (blue cards),
 * supports status/category filtering and keyword search with shareable URLs
 * (`?status=unread&category=Academic&q=climate`), expandable reviews, and the shared
 * Dark (default) / Light backdrop toggle (`ob-theme`).
 */

import { ExpandableSearch } from "../js/components/expandable-search.js";
import { matchesSearchQuery } from "../js/utils/url-state.js";

const THEME_STORAGE_KEY = "ob-theme";
const CSV_PATH = "books.csv";

const HTML_ESCAPE_MAP = Object.freeze({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
});

const CHEVRON_SVG = `
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polyline points="6 9 12 15 18 9"></polyline>
  </svg>
`;

/**
 * Escapes HTML special characters before interpolating CSV content.
 *
 * @param {unknown} value
 * @returns {string}
 */
function escapeHtml(value) {
  if (value === null || value === undefined) {
    return "";
  }
  return String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPE_MAP[char]);
}

/**
 * RFC 4180 character-by-character CSV parser supporting quoted fields,
 * embedded commas, escaped double quotes (""), and CRLF/LF newlines.
 *
 * @param {string} csvText
 * @returns {string[][]}
 */
function parseCsvRows(csvText) {
  if (!csvText || typeof csvText !== "string") {
    return [];
  }

  const input = csvText.charCodeAt(0) === 0xfeff ? csvText.slice(1) : csvText;
  const rows = [];
  let currentRow = [];
  let currentCell = "";
  let inQuotes = false;

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    const nextChar = input[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentCell += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentCell += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      currentRow.push(currentCell);
      currentCell = "";
    } else if (char === "\r" && nextChar === "\n") {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = "";
      i += 1;
    } else if (char === "\n" || char === "\r") {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = "";
    } else {
      currentCell += char;
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    rows.push(currentRow);
  }

  return rows.filter((row) => row.some((cell) => cell.trim() !== ""));
}

/**
 * Normalizes a category cell to `"Fiction"`, `"Nonfiction"`, or `"Academic"`.
 *
 * @param {string} rawCategory
 * @returns {"Fiction"|"Nonfiction"|"Academic"}
 */
function normalizeCategory(rawCategory) {
  const cleaned = rawCategory.trim().toLowerCase().replace(/[\s-]+/g, "");
  if (cleaned === "fiction") {
    return "Fiction";
  }
  if (cleaned === "academic") {
    return "Academic";
  }
  return "Nonfiction";
}

/**
 * Parses `books.csv` into normalized book records while strictly preserving
 * the exact order in which rows appear in the CSV file.
 *
 * @param {string} csvText
 * @returns {Array<{
 *   id: number,
 *   title: string,
 *   author: string,
 *   category: "Fiction"|"Nonfiction"|"Academic",
 *   read: boolean,
 *   review: string
 * }>}
 */
function parseBooksCsv(csvText) {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    return [];
  }

  const headers = rows[0].map((header) => header.trim().toLowerCase());
  const colIndex = {
    title: headers.indexOf("title"),
    author: headers.indexOf("author"),
    category: headers.indexOf("category"),
    read: headers.indexOf("read"),
    review: headers.indexOf("review")
  };

  const getCell = (row, idx) => (idx >= 0 && idx < row.length ? row[idx].trim() : "");
  const readTruthyValues = new Set(["yes", "y", "true", "1", "read"]);

  const books = [];
  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    const title = getCell(row, colIndex.title);
    if (!title) {
      continue;
    }

    const rawRead = getCell(row, colIndex.read).toLowerCase();
    books.push({
      id: books.length,
      title,
      author: getCell(row, colIndex.author),
      category: normalizeCategory(getCell(row, colIndex.category)),
      read: readTruthyValues.has(rawRead),
      review: getCell(row, colIndex.review)
    });
  }

  return books;
}

/**
 * Initializes the shared Dark (default) / Light backdrop toggle button.
 */
function initThemeToggle() {
  const buttons = document.querySelectorAll("[data-theme-toggle]");

  function getTheme() {
    return document.documentElement.dataset.theme === "light" ? "light" : "dark";
  }

  function syncButtons() {
    const isLight = getTheme() === "light";
    const label = isLight ? "Switch to dark mode" : "Switch to light mode";
    buttons.forEach((button) => {
      button.setAttribute("aria-label", label);
      button.setAttribute("title", label);
      button.setAttribute("aria-pressed", String(isLight));
    });
  }

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", theme === "light" ? "#f8faf9" : "#14171a");
    }
    syncButtons();
  }

  syncButtons();
  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      setTheme(getTheme() === "dark" ? "light" : "dark");
    });
  });
}

/**
 * Builds HTML markup for a single book card in its single-colour box theme.
 *
 * @param {Object} book
 * @param {"box--green"|"box--blue"} boxClass
 * @param {boolean} isOpen
 * @returns {string}
 */
function buildBookCardMarkup(book, boxClass, isOpen) {
  const statusClass = book.read ? "book-status--read" : "book-status--unread";
  const statusLabel = book.read ? "✓ Read" : "To Read";
  const hasReview = book.review.length > 0;
  const authorMarkup = book.author
    ? `<span class="book-author">${escapeHtml(book.author)}</span>`
    : "";

  const badgesMarkup = `
    <span class="book-badges">
      <span class="tag">${escapeHtml(book.category)}</span>
      <span class="book-status ${statusClass}">${statusLabel}</span>
      ${hasReview ? `<span class="book-review-cue" aria-hidden="true">${CHEVRON_SVG}</span>` : ""}
    </span>
  `;

  if (!hasReview) {
    return `
      <article class="book-card card ${boxClass}" data-book-id="${book.id}" role="listitem">
        <div class="book-row">
          <div class="book-info">
            <span class="book-title">${escapeHtml(book.title)}</span>
            ${authorMarkup}
          </div>
          ${badgesMarkup}
        </div>
      </article>
    `;
  }

  return `
    <article class="book-card card ${boxClass} ${isOpen ? "is-open" : ""}" data-book-id="${book.id}" role="listitem">
      <button
        type="button"
        class="book-row book-toggle"
        aria-expanded="${isOpen}"
        aria-controls="book-review-${book.id}"
      >
        <div class="book-info">
          <span class="book-title">${escapeHtml(book.title)}</span>
          ${authorMarkup}
        </div>
        ${badgesMarkup}
      </button>
      <div class="book-review" id="book-review-${book.id}" ${isOpen ? "" : "hidden"}>
        <p class="prose">${escapeHtml(book.review)}</p>
      </div>
    </article>
  `;
}

document.addEventListener("DOMContentLoaded", async () => {
  initThemeToggle();

  const progressPill = document.getElementById("rl-progress-pill");
  const statusFilterEl = document.getElementById("status-filter");
  const categoryFilterEl = document.getElementById("category-filter");
  const statusBanner = document.getElementById("rl-status");
  const generalSection = document.getElementById("general-section");
  const generalList = document.getElementById("general-list");
  const generalCount = document.getElementById("general-count");
  const academicSection = document.getElementById("academic-section");
  const academicList = document.getElementById("academic-list");
  const academicCount = document.getElementById("academic-count");

  let allBooks = [];
  let statusFilter = "all";
  let categoryFilter = "all";
  let searchQuery = (new URLSearchParams(window.location.search).get("q") || "").trim();
  const expandedBookIds = new Set();

  /**
   * Marks the pill matching `value` as pressed within a filter toolbar.
   */
  function syncPills(toolbar, key, value) {
    toolbar.querySelectorAll("button.filter-pill").forEach((pill) => {
      pill.setAttribute("aria-pressed", String(pill.dataset[key] === value));
    });
  }

  /**
   * Returns the valid pill value requested by `?key=` (case-insensitive), or "all".
   */
  function readUrlFilter(toolbar, key) {
    const requested = new URLSearchParams(window.location.search).get(key);
    const values = [...toolbar.querySelectorAll("button.filter-pill")].map(
      (pill) => pill.dataset[key]
    );
    return (
      values.find((value) => value.toLowerCase() === requested?.trim().toLowerCase()) ?? "all"
    );
  }

  /**
   * Mirrors active filters into the URL, omitting the "all" defaults.
   */
  function syncUrl() {
    const params = new URLSearchParams();
    if (statusFilter !== "all") {
      params.set("status", statusFilter);
    }
    if (categoryFilter !== "all") {
      params.set("category", categoryFilter);
    }
    if (searchQuery) {
      params.set("q", searchQuery);
    }
    const search = params.toString();
    try {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${search ? `?${search}` : ""}${window.location.hash}`
      );
    } catch {
      // Ignore environments where history updates are unavailable
    }
  }

  function render() {
    const readTotal = allBooks.filter((book) => book.read).length;
    if (progressPill) {
      progressPill.textContent = `${readTotal} / ${allBooks.length} Read`;
    }

    const filtered = allBooks.filter((book) => {
      if (statusFilter === "read" && !book.read) {
        return false;
      }
      if (statusFilter === "unread" && book.read) {
        return false;
      }
      if (categoryFilter !== "all" && book.category !== categoryFilter) {
        return false;
      }
      return matchesSearchQuery(searchQuery, [
        book.title,
        book.author,
        book.category,
        book.review
      ]);
    });

    const generalBooks = filtered.filter((book) => book.category !== "Academic");
    const academicBooks = filtered.filter((book) => book.category === "Academic");

    if (filtered.length === 0) {
      statusBanner.hidden = false;
      statusBanner.innerHTML = `<p class="status-message error">No books match your filters or search.</p>`;
      generalSection.hidden = true;
      academicSection.hidden = true;
      return;
    }

    statusBanner.hidden = true;
    statusBanner.innerHTML = "";

    generalSection.hidden = generalBooks.length === 0;
    generalCount.textContent = `${generalBooks.length}`;
    generalList.innerHTML = generalBooks
      .map((book) => buildBookCardMarkup(book, "box--green", expandedBookIds.has(book.id)))
      .join("");

    academicSection.hidden = academicBooks.length === 0;
    academicCount.textContent = `${academicBooks.length}`;
    academicList.innerHTML = academicBooks
      .map((book) => buildBookCardMarkup(book, "box--blue", expandedBookIds.has(book.id)))
      .join("");
  }

  function handleReviewToggle(event) {
    const toggleBtn = event.target.closest("button.book-toggle");
    if (!toggleBtn) {
      return;
    }
    const card = toggleBtn.closest(".book-card");
    if (!card) {
      return;
    }
    const bookId = Number.parseInt(card.dataset.bookId, 10);
    const willOpen = !expandedBookIds.has(bookId);

    if (willOpen) {
      expandedBookIds.add(bookId);
    } else {
      expandedBookIds.delete(bookId);
    }

    card.classList.toggle("is-open", willOpen);
    toggleBtn.setAttribute("aria-expanded", String(willOpen));
    const panel = card.querySelector(".book-review");
    if (panel) {
      panel.hidden = !willOpen;
    }
  }

  generalList.addEventListener("click", handleReviewToggle);
  academicList.addEventListener("click", handleReviewToggle);

  statusFilterEl.addEventListener("click", (event) => {
    const button = event.target.closest("button.filter-pill");
    if (!button || !button.dataset.status) {
      return;
    }
    statusFilter = button.dataset.status;
    syncPills(statusFilterEl, "status", statusFilter);
    syncUrl();
    render();
  });

  categoryFilterEl.addEventListener("click", (event) => {
    const button = event.target.closest("button.filter-pill");
    if (!button || !button.dataset.category) {
      return;
    }
    categoryFilter = button.dataset.category;
    syncPills(categoryFilterEl, "category", categoryFilter);
    syncUrl();
    render();
  });

  statusFilter = readUrlFilter(statusFilterEl, "status");
  categoryFilter = readUrlFilter(categoryFilterEl, "category");
  syncPills(statusFilterEl, "status", statusFilter);
  syncPills(categoryFilterEl, "category", categoryFilter);

  try {
    const response = await fetch(CSV_PATH);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const csvText = await response.text();
    allBooks = parseBooksCsv(csvText);

    new ExpandableSearch({
      container: document.getElementById("search-container"),
      label: "Search reading list",
      initialQuery: searchQuery,
      onSearchChange: (query) => {
        searchQuery = query;
        syncUrl();
        render();
      }
    });

    render();
  } catch {
    statusBanner.hidden = false;
    statusBanner.innerHTML = `<p class="status-message error">Unable to load reading list.</p>`;
    generalSection.hidden = true;
    academicSection.hidden = true;
  }
});
