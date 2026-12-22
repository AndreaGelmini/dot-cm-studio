import { validateRows } from "./model.ts";
// CSV with quoted cells, escaped quotes, CRLF and comma/semicolon separator.
export function parseDataset(text, filename = "") {
  if (!filename.toLowerCase().endsWith(".csv")) {
    const rows = JSON.parse(text);
    validateRows(rows);
    return rows;
  }
  text = text.replace(/^\uFEFF/, "");
  const first = text.split(/\r?\n/, 1)[0].replace(/"(?:""|[^"])*"/g, "");
  const sep = first.includes(";") && !first.includes(",") ? ";" : ",";
  const table = [];
  let row = [],
    cell = "",
    quote = false,
    closed = false,
    touched = false;
  function endCell() {
    row.push(cell);
    cell = "";
    closed = false;
  }
  function endRow() {
    endCell();
    if (touched) table.push(row);
    row = [];
    touched = false;
  }
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch !== "\n" && ch !== "\r") touched = true;
    if (quote) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        quote = false;
        closed = true;
      } else cell += ch;
    } else if (ch === sep) endCell();
    else if (ch === "\n" || ch === "\r") {
      endRow();
      if (ch === "\r" && text[i + 1] === "\n") i++;
    } else if (ch === '"' && !cell && !closed) quote = true;
    else if (closed || ch === '"') throw Error("Malformed CSV");
    else cell += ch;
  }
  if (quote) throw Error("CSV: unclosed quotes");
  if (row.length || cell || closed) endRow();
  const keys = (table.shift() || []).map((k) => k.trim());
  if (
    !keys.length ||
    keys.some(
      (k) => !k || ["__proto__", "constructor", "prototype"].includes(k),
    ) ||
    new Set(keys).size !== keys.length
  )
    throw Error("Invalid or duplicate CSV headers");
  const rows = table.map((r, i) => {
    if (r.length !== keys.length)
      throw Error("CSV: invalid column count on row " + (i + 2));
    return Object.fromEntries(keys.map((k, j) => [k, r[j]]));
  });
  validateRows(rows);
  return rows;
}
