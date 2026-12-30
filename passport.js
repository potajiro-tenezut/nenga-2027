(() => {
  "use strict";
  const keys = Object.freeze(["wheel", "fortune", "star", "post"]);
  const storageKey = "new-year-park-2027-stamps-v2";
  const clean = (value) => new Set(Array.isArray(value) ? value.filter((key) => keys.includes(key)) : []);
  function read() {
    try { return clean(JSON.parse(window.localStorage.getItem(storageKey) || "[]")); }
    catch { return new Set(); }
  }
  let stamps = read();
  function notify() { window.dispatchEvent(new CustomEvent("park:stamps")); }
  window.ParkPassport = Object.freeze({
    keys,
    has: (key) => stamps.has(key),
    count: () => stamps.size,
    canReadComic: () => stamps.size >= 2,
    collect(key) {
      if (!keys.includes(key)) return false;
      // 別タブで集めたスタンプも残す。
      stamps = new Set([...stamps, ...read()]);
      if (stamps.has(key)) return false;
      stamps.add(key);
      try { window.localStorage.setItem(storageKey, JSON.stringify([...stamps])); } catch { /* 保存不可でも同じ画面内では遊べる */ }
      notify();
      return true;
    }
  });
  window.addEventListener("storage", (event) => {
    if (event.key === storageKey || event.key === null) { stamps = read(); notify(); }
  });
})();
