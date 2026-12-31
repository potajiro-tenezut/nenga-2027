(() => {
  "use strict";
  const keys = Object.freeze(["wheel", "fortune", "star", "post"]);
  const storageKey = "new-year-park-2027-stamps-v3";
  const tokenKey = "new-year-park-2027-session-v1";
  let authenticated = false, stamps = new Set(), token = null;
  const clean = value => new Set(Array.isArray(value) ? value.filter(key => keys.includes(key)) : []);
  function notify() { window.dispatchEvent(new CustomEvent("park:stamps")); }
  function save() { try { window.sessionStorage.setItem(storageKey, JSON.stringify([...stamps])); } catch {} }
  function restoreStamps() { try { stamps = clean(JSON.parse(window.sessionStorage.getItem(storageKey)||"[]")); } catch { stamps = new Set(); } }
  async function restore() {
    authenticated = false; notify();
    try {
      token = window.sessionStorage.getItem(tokenKey);
      if (!token) return;
      const result = await window.NengaAPI.request("parkSession", { token });
      if (!result.authenticated) throw new Error("INVALID_SESSION");
      authenticated = true; restoreStamps(); stamps.add("post"); save(); notify();
    } catch { token = null; stamps = new Set(); try { window.sessionStorage.removeItem(tokenKey); } catch {} notify(); }
  }
  window.ParkPassport = Object.freeze({
    keys, isAuthenticated: () => authenticated,
    has: key => authenticated && stamps.has(key),
    count: () => authenticated ? stamps.size : 0,
    canReadComic: () => authenticated && stamps.has("post") && stamps.size >= 2,
    authenticate(value, demo=false) {
      if (!value && !demo) return;
      if (!authenticated) stamps = new Set();
      token = value; authenticated = true; stamps.add("post");
      try { if (!demo) window.sessionStorage.setItem(tokenKey, value); } catch {}
      save(); notify();
    },
    collect(key) {
      if (!authenticated || key === "post" || !keys.includes(key) || stamps.has(key)) return false;
      stamps.add(key); save(); notify(); return true;
    }
  });
  window.addEventListener("pageshow", restore);
  restore();
})();
