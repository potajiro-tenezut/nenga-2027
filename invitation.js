(() => {
  "use strict";
  // 入口IDから来た場合も、以前の認証・スタンプを持ち越さない。
  for (const key of ["new-year-park-2027-session-v1", "new-year-park-2027-stamps-v3"]) {
    try { window.sessionStorage.removeItem(key); } catch {}
  }
  const title = () => { document.title = `${window.ParkContent.text("guest.title")}｜ニューイヤーパーク`; };
  window.addEventListener("park:content", title); title();
})();
