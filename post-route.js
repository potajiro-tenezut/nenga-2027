(() => {
  "use strict";
  const dialog = document.getElementById("post-dialog");
  const hint = document.getElementById("post-comic-hint");
  function openPost() {
    if (window.location.hash !== "#post") return;
    hint.hidden = false;
    // 通常のポストと同じ入口を使い、ID・返信の認可は既存処理に任せる。
    if (!dialog.open) document.getElementById("post-entry").click();
  }
  dialog.addEventListener("close", () => {
    hint.hidden = true;
    if (window.location.hash === "#post") {
      window.history.replaceState(null, "", window.location.pathname + window.location.search + "#comic");
    }
  });
  window.addEventListener("hashchange", openPost);
  window.addEventListener("pageshow", openPost);
  openPost();
})();
