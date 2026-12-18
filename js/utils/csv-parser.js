/**
 * RFC 4180 CSV Parser
 *
 * Implements a character-by-character state machine so quoted fields, embedded
 * commas, escaped double quotes (""), and mixed CRLF/LF line endings parse
 * reliably without regex backtracking issues.
 */

/**
 * Parses raw CSV text into a 2D array of string cells.
 *
 * @param {string} csvText
 * @returns {string[][]}
 */
export function parseCsvRows(csvText) {
  if (!csvText || typeof csvText !== "string") {
    return [];
  }

  // Strip optional UTF-8 BOM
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
        i += 1; // Skip escaped quote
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

  // Flush final cell/row if non-empty
  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    rows.push(currentRow);
  }

  // Filter out trailing/blank lines
  return rows.filter((row) => row.some((cell) => cell.trim() !== ""));
}

/**
 * Parses timeline achievement CSV text into normalized event records.
 *
 * @param {string} csvText
 * @returns {Array<{
 *   month: number,
 *   year: number,
 *   event: string,
 *   category: string[],
 *   description: string,
 *   link: string
 * }>}
 */
export function parseAchievementsCsv(csvText) {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    return [];
  }

  const headers = rows[0].map((header) => header.trim().toLowerCase());
  const colIndex = {
    month: headers.indexOf("month"),
    year: headers.indexOf("year"),
    event: headers.indexOf("event"),
    category: headers.indexOf("category"),
    description: headers.indexOf("description"),
    link: headers.indexOf("link")
  };

  const getCell = (row, idx) => (idx >= 0 && idx < row.length ? row[idx].trim() : "");

  const records = [];
  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    const parsedMonth = Number.parseInt(getCell(row, colIndex.month), 10);
    const parsedYear = Number.parseInt(getCell(row, colIndex.year), 10);
    const eventTitle = getCell(row, colIndex.event);
    const rawCategory = getCell(row, colIndex.category);

    if (!eventTitle) {
      continue;
    }

    records.push({
      month: Number.isFinite(parsedMonth) ? Math.max(1, Math.min(12, parsedMonth)) : 1,
      year: Number.isFinite(parsedYear) ? parsedYear : 2000,
      event: eventTitle,
      category: rawCategory
        ? rawCategory.split("|").map((cat) => cat.trim()).filter(Boolean)
        : [],
      description: getCell(row, colIndex.description),
      link: getCell(row, colIndex.link)
    });
  }

  return records;
}
