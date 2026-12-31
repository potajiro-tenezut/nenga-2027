(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const t = (key, variables) => window.ParkContent.text(key, variables);
  const navigation = window.ComicNavigation;
  const progressKey = "new-year-park-2027-serendipity-page";
  let page = 1;
  try { page = navigation.page(window.localStorage.getItem(progressKey) || 1); } catch { /* 保存不要でも読める */ }
  let currentImage, preload, gesture = null;
  let loadState = "loading";
  let suppressClick = false;
  let pointerType = "mouse";
  const stage = $("reader-stage");
  for (let number = 1; number <= navigation.total; number++) {
    const option = document.createElement("option");
    option.value = String(number); option.textContent = `${number} / ${navigation.total}`;
    $("reader-page").append(option);
  }
  function labels() {
    document.title = `Serendipity｜${t("comic.title")}`;
    $("reader-counter").textContent = t("comic.page", { page, total: navigation.total });
    $("reader-lock-count").textContent = t("comic.locked", { remaining: Math.max(0, 2 - window.ParkPassport.count()) });
    $("reader-load-status").textContent = loadState === "ready" ? "" : t(loadState === "error" ? "comic.error" : "comic.loading");
    stage.setAttribute("aria-label", `${t("comic.page", { page, total: navigation.total })}、${t("comic.next")}`);
    stage.setAttribute("aria-disabled", String(page === navigation.total));
    stage.title = t("comic.clickHint");
  }
  function render() {
    if (!window.ParkPassport.canReadComic()) return;
    $("reader-next").disabled = page === navigation.total;
    $("reader-previous").disabled = page === 1;
    $("reader-page").value = String(page);
    $("reader-finished").hidden = true;
    $("reader-retry").hidden = true;
    loadState = "loading"; stage.setAttribute("aria-busy", "true"); labels();
    const image = new Image(); currentImage = image;
    image.width = 1400; image.height = 1987;
    image.alt = `Serendipity ${page} / ${navigation.total} ページ`;
    image.draggable = false; image.decoding = "async";
    image.addEventListener("load", () => {
      if (currentImage !== image) return;
      loadState = "ready"; stage.setAttribute("aria-busy", "false"); labels();
      $("reader-finished").hidden = page !== navigation.total;
      // 1枚先だけを先読み。36ページを一度にダウンロードしない。
      if (page < navigation.total) { preload = new Image(); preload.src = navigation.image(page + 1); }
    });
    image.addEventListener("error", () => {
      if (currentImage !== image) return;
      loadState = "error"; stage.setAttribute("aria-busy", "false");
      $("reader-retry").hidden = false; labels();
    });
    stage.replaceChildren(image); image.src = navigation.image(page);
    try { window.localStorage.setItem(progressKey, String(page)); } catch { /* 続きの保存は任意 */ }
  }
  function go(value) {
    if (!window.ParkPassport.canReadComic()) return;
    const next = navigation.page(value);
    if (next === page) return;
    page = next; render();
  }
  function gate() {
    const open = window.ParkPassport.canReadComic();
    $("reader-locked").hidden = open; $("reader").hidden = !open;
    if (open && !currentImage) render();
    if (!open) { currentImage = null; preload = null; stage.replaceChildren(); gesture = null; }
    labels();
  }
  $("reader-next").addEventListener("click", () => go(page + 1));
  $("reader-previous").addEventListener("click", () => go(page - 1));
  $("reader-restart").addEventListener("click", () => go(1));
  $("reader-page").addEventListener("change", (event) => go(event.target.value));
  $("reader-retry").addEventListener("click", render);
  $("reader-zoom").addEventListener("click", () => {
    const enlarged = document.body.classList.toggle("reader-zoomed");
    $("reader-zoom").setAttribute("aria-pressed", String(enlarged));
    $("reader-zoom").textContent = enlarged ? "全体表示に戻す" : "拡大して読む";
    if (!enlarged) window.scrollTo({ top: 0, behavior: "instant" });
  });
  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || (event.target !== stage && /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(event.target.tagName))) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      if (!window.ParkPassport.canReadComic()) return;
      event.preventDefault(); go(page + (event.key === "ArrowLeft" ? 1 : -1));
    }
  });
  stage.addEventListener("pointerdown", (event) => {
    suppressClick = false; pointerType = event.pointerType;
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) { gesture = null; suppressClick = true; return; }
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, at: performance.now() };
  });
  stage.addEventListener("pointercancel", () => { gesture = null; suppressClick = true; });
  stage.addEventListener("pointerup", (event) => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
    const scale = window.visualViewport?.scale || 1;
    const direction = navigation.swipe(dx, dy, performance.now() - gesture.at, scale);
    suppressClick = pointerType !== "mouse" || Math.abs(dx) > 6 || Math.abs(dy) > 6 || scale > 1.01;
    gesture = null;
    if (direction) go(page + direction);
  });
  stage.addEventListener("click", (event) => {
    // スワイプ後の互換クリックを無視。キーボード・支援技術の操作は受け付ける。
    if (event.detail === 0 || !suppressClick) go(page + 1);
  });
  window.addEventListener("park:content", labels);
  window.addEventListener("park:stamps", gate);
  window.addEventListener("pageshow", gate);
  gate();
})();
