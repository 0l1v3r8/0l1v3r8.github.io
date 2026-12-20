/**
 * URL Filter State Helpers
 *
 * Reads and writes shareable filter state in the query string so filtered
 * views can be deep-linked, e.g.:
 *   timeline.html?category=Athletic,Adventure
 *   timeline.html?category=Academic&q=climate
 *   timeline.html?sort=asc
 *
 * Writing uses `history.replaceState`, so filtering never pollutes the
 * browser's back-button history, and default values are omitted to keep the
 * unfiltered URL clean.
 */

/**
 * Parses `?category=`, `?q=`, and `?sort=` from the current URL.
 *
 * @param {string[]} [availableCategories=[]] Valid category names; requested
 *   categories are matched case-insensitively and unknown names are dropped.
 * @returns {{ categories: string[], query: string, sort: "asc"|"desc"|null }}
 */
export function parseUrlFilterState(availableCategories = []) {
  const params = new URLSearchParams(window.location.search);

  const requested = (params.get("category") || "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);

  const categories = [];
  for (const name of requested) {
    const match = availableCategories.find((cat) => cat.toLowerCase() === name);
    if (match && !categories.includes(match)) {
      categories.push(match);
    }
  }

  const query = (params.get("q") || "").trim();
  const rawSort = (params.get("sort") || "").trim().toLowerCase();
  const sort = rawSort === "asc" || rawSort === "desc" ? rawSort : null;

  return { categories, query, sort };
}

/**
 * Writes filter state back into the URL without adding a history entry.
 * Empty categories, blank queries, and the default sort are omitted.
 *
 * @param {Object} state
 * @param {string[]} [state.categories=[]]
 * @param {string} [state.query=""]
 * @param {"asc"|"desc"|null} [state.sort=null]
 * @param {"asc"|"desc"} [state.defaultSort="desc"]
 */
export function syncUrlFilterState({
  categories = [],
  query = "",
  sort = null,
  defaultSort = "desc"
} = {}) {
  const params = new URLSearchParams();
  if (categories.length > 0) {
    params.set("category", categories.join(","));
  }
  if (query.trim()) {
    params.set("q", query.trim());
  }
  if (sort && sort !== defaultSort) {
    params.set("sort", sort);
  }

  // Keep commas readable in shared links
  const search = params.toString().replaceAll("%2C", ",");
  const nextUrl = `${window.location.pathname}${search ? `?${search}` : ""}${window.location.hash}`;
  try {
    window.history.replaceState(null, "", nextUrl);
  } catch {
    // Ignore environments where history updates are unavailable
  }
}

/**
 * Returns true when every whitespace-separated token in `query` appears
 * somewhere in the combined `fields` text (case-insensitive).
 *
 * @param {string} query
 * @param {Array<string|undefined|null>} fields
 * @returns {boolean}
 */
export function matchesSearchQuery(query, fields) {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) {
    return true;
  }
  const haystack = fields
    .filter((field) => field !== undefined && field !== null)
    .join(" ")
    .toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}
