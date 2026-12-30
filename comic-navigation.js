(() => {
  "use strict";
  const total = 36;
  window.ComicNavigation = Object.freeze({
    total,
    page(value) {
      const number = Number(value);
      return Number.isInteger(number) ? Math.max(1, Math.min(total, number)) : 1;
    },
    swipe(dx, dy, duration, scale = 1) {
      // 右綴じ。縦スクロール・ピンチ拡大・小さなタップはページを変えない。
      if (scale > 1.01 || duration > 1200 || Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.5) return 0;
      return dx > 0 ? 1 : -1;
    },
    image(page) { return `./assets/comic/page-${String(this.page(page)).padStart(2, "0")}.webp`; }
  });
})();
