(() => {
  "use strict";
  const defaults = window.PARK_DEFAULTS;
  const texts = { ...defaults.texts };
  let fortunes = defaults.fortunes.map((item) => ({ ...item }));
  function text(key, replacements = {}) {
    let value = Object.hasOwn(texts, key) ? texts[key] : "";
    for (const [name, replacement] of Object.entries(replacements)) value = value.split(`{${name}}`).join(String(replacement));
    return value;
  }
  function apply() {
    document.querySelectorAll("[data-copy]").forEach((element) => {
      if (element.closest("dialog[open]")) return;
      if (Object.hasOwn(texts, element.dataset.copy)) element.textContent = text(element.dataset.copy);
    });
    document.querySelectorAll("[data-copy-placeholder]").forEach((element) => {
      if (element.closest("dialog[open]")) return;
      if (Object.hasOwn(texts, element.dataset.copyPlaceholder)) element.placeholder = text(element.dataset.copyPlaceholder);
    });
    document.title = text("site.title");
    for (const id of ["year", "parade-year"]) {
      const element = document.getElementById(id);
      if (element) element.textContent = text("site.year");
    }
  }
  function validFortunes(rows) {
    const ids = new Set();
    return Array.isArray(rows) && rows.length > 0 && rows.length <= 50 && rows.every((item) => {
      if (!item || typeof item.id !== "string" || !/^[a-z0-9_-]{1,40}$/.test(item.id) || ids.has(item.id) ||
          typeof item.rank !== "string" || !item.rank || item.rank.length > 40 ||
          typeof item.title !== "string" || !item.title || item.title.length > 120 ||
          typeof item.message !== "string" || !item.message || item.message.length > 1000 ||
          typeof item.secret !== "boolean" || !Number.isFinite(item.weight) || item.weight <= 0 || item.weight > 10000) return false;
      ids.add(item.id); return true;
    });
  }
  async function load() {
    apply();
    if (new URLSearchParams(window.location.search).get("demo") === "1" || !window.NengaAPI.isConfigured()) return;
    try {
      const data = await window.NengaAPI.request("content", {}, { timeoutMs: 7000 });
      if (!data.texts || typeof data.texts !== "object" || !validFortunes(data.fortunes)) return;
      for (const key of Object.keys(defaults.texts)) {
        const value = data.texts[key];
        if (typeof value === "string" && value.length <= 3000 && !value.includes("\0") &&
            (key !== "site.year" || /^\d{4}$/.test(value))) texts[key] = value;
      }
      fortunes = data.fortunes.map((item) => ({ ...item }));
      apply();
      window.dispatchEvent(new CustomEvent("park:content"));
    } catch { /* 個別情報はキャッシュしない。公開文章の取得失敗時は静的な初期値で遊べる。 */ }
  }
  window.ParkContent = Object.freeze({ text, fortunes: () => fortunes.map((item) => ({ ...item })), ready: load() });
})();
