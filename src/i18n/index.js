import it from "./it.json";

const dictionaries = { en: {}, it };
const listeners = new Set();
const storageKey = "detihnnt.language";
function initialLanguage() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (Object.hasOwn(dictionaries, saved)) return saved;
  } catch {
    /* Storage may be disabled. */
  }
  return navigator.language?.toLowerCase().startsWith("it") ? "it" : "en";
}
let language = initialLanguage();
document.documentElement.lang = language;
export const getLanguage = () => language;
export function subscribeLanguage(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function setLanguage(next) {
  if (!Object.hasOwn(dictionaries, next) || next === language) return;
  language = next;
  document.documentElement.lang = next;
  try {
    localStorage.setItem(storageKey, next);
  } catch {
    /* In-memory fallback. */
  }
  listeners.forEach((listener) => listener());
}
const prefixes = [
  "Folder:",
  "Unsupported resource:",
  "Missing image resource:",
  "Image not found or ambiguous:",
  "Could not decode",
  "Link the folder containing",
  "Invalid image:",
  "CSV: invalid column count on row",
  "Format not supported by browser:",
];
export function t(message) {
  if (typeof message !== "string" || language === "en") return message;
  const leading = message.match(/^\s*/)[0],
    trailing = message.match(/\s*$/)[0];
  const key = message.trim(),
    dict = dictionaries[language];
  if (Object.hasOwn(dict, key)) return leading + dict[key] + trailing;
  for (const prefix of prefixes) {
    if (key.startsWith(prefix + " "))
      return (
        leading +
        (dict[prefix] || prefix) +
        " " +
        t(key.slice(prefix.length + 1)) +
        trailing
      );
  }
  return message;
}
