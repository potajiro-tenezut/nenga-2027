(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const t = (key, variables) => window.ParkContent.text(key, variables);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const passport = window.ParkPassport;
  const stampKeys = passport.keys;
  const dialogOpeners = new WeakMap();
  let confettiTimer, rideTimer, fortuneTimer;
  let stars = 0;

  function updateStamps() {
    document.querySelectorAll("[data-stamp]").forEach((element) => {
      const collected = passport.has(element.dataset.stamp);
      element.classList.toggle("collected", collected);
      element.querySelector(".stamp-state").textContent = t(collected ? "passport.collected" : "passport.notYet");
    });
    $("stamp-count").textContent = String(passport.count());
    $("parade-button").disabled = passport.count() < stampKeys.length;
    $("parade-button").textContent = passport.count() === stampKeys.length ? t("passport.open") : t("passport.locked", { remaining: stampKeys.length - passport.count() });
    const unlocked = passport.canReadComic();
    $("comic-entry").classList.toggle("is-unlocked", unlocked);
    $("comic-read-link").hidden = !unlocked;
    $("comic-lock").hidden = unlocked;
    $("comic-lock").textContent = t("comic.locked", { remaining: Math.max(0, 2 - passport.count()) });
    $("comic-entry-status").textContent = t(unlocked ? "comic.unlocked" : "comic.unlockHint");
  }
  function celebrate() {
    const container = $("confetti");
    window.clearTimeout(confettiTimer); container.replaceChildren();
    if (reducedMotion.matches) return;
    const colors = ["#dc826b", "#e7bf67", "#75a795", "#92b9c5", "#e5a4a2"];
    for (let index = 0; index < 32; index++) {
      const piece = document.createElement("i"); piece.className = "confetti-piece";
      piece.style.left = `${Math.random() * 100}%`; piece.style.backgroundColor = colors[index % colors.length];
      piece.style.animationDelay = `${Math.random() * .45}s`; container.append(piece);
    }
    confettiTimer = window.setTimeout(() => container.replaceChildren(), 3400);
  }
  function collectStamp(key) {
    if (!passport.collect(key)) return;
    $("stamp-status").textContent = `${t(`${key}.title`)}のスタンプをあつめました。${passport.count()} / ${stampKeys.length}。`;
    celebrate();
  }
  function openDialog(id, trigger) {
    const dialog = $(id);
    if (!dialog || dialog.open) return;
    dialogOpeners.set(dialog, trigger); dialog.showModal();
    if (id === "post-dialog") collectStamp("post");
    if (id === "parade-dialog") celebrate();
  }
  document.querySelectorAll("[data-open]").forEach((button) => button.addEventListener("click", () => openDialog(button.dataset.open, button)));
  document.querySelectorAll("[data-close]").forEach((button) => button.addEventListener("click", () => button.closest("dialog").close()));
  document.querySelectorAll("dialog").forEach((dialog) => {
    dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener("close", () => {
      const opener = dialogOpeners.get(dialog);
      if (opener?.isConnected && !document.querySelector("dialog[open]")) opener.focus({ preventScroll: true });
      dialogOpeners.delete(dialog);
    });
  });
  $("enter-park").addEventListener("click", () => {
    $("entry-label").textContent = t("hero.entryAfter");
    $("attractions").scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth", block: "start" });
    celebrate();
  });
  $("ride-button").addEventListener("click", () => {
    if ($("ride-button").disabled) return;
    $("ride-button").disabled = true; $("ride-button").textContent = t("wheel.busy");
    $("wheel-result-title").textContent = t("wheel.ridingTitle"); $("wheel-result-body").textContent = t("wheel.ridingBody");
    $("ride-wheel").classList.remove("is-riding"); void $("ride-wheel").offsetWidth; $("ride-wheel").classList.add("is-riding");
    rideTimer = window.setTimeout(() => {
      const index = Math.floor(Math.random() * 5);
      $("wheel-result-title").textContent = t(`wheel.view.${index}.title`);
      $("wheel-result-body").textContent = t(`wheel.view.${index}.body`);
      $("ride-button").disabled = false; $("ride-button").textContent = t("wheel.again"); collectStamp("wheel");
    }, reducedMotion.matches ? 150 : 3600);
  });
  $("wheel-dialog").addEventListener("close", () => {
    window.clearTimeout(rideTimer); $("ride-wheel").classList.remove("is-riding"); $("ride-button").disabled = false;
    $("ride-button").textContent = t("wheel.start"); $("wheel-result-title").textContent = t("wheel.initialTitle"); $("wheel-result-body").textContent = t("wheel.initialBody");
  });
  $("fortune-button").addEventListener("click", () => {
    if ($("fortune-button").disabled) return;
    $("fortune-button").disabled = true; $("fortune-button").textContent = t("fortune.drawing");
    $("fortune-stage").classList.add("drawing"); $("fortune-dialog").classList.remove("secret");
    $("fortune-rank").hidden = true; $("fortune-rarity").hidden = true;
    $("fortune-result-title").textContent = t("fortune.drawing"); $("fortune-result-body").textContent = "";
    fortuneTimer = window.setTimeout(() => {
      const result = window.NengaFortune.draw(window.ParkContent.fortunes());
      $("fortune-stage").classList.remove("drawing"); $("fortune-dialog").classList.toggle("secret", result.secret);
      $("fortune-rank").textContent = result.rank; $("fortune-rank").hidden = false;
      $("fortune-rarity").textContent = t("fortune.rare"); $("fortune-rarity").hidden = !result.secret;
      $("fortune-result-title").textContent = result.title; $("fortune-result-body").textContent = result.message;
      $("fortune-button").disabled = false; $("fortune-button").textContent = t("fortune.again");
      collectStamp("fortune"); if (result.secret) celebrate();
    }, reducedMotion.matches ? 150 : 1150);
  });
  $("fortune-dialog").addEventListener("close", () => {
    window.clearTimeout(fortuneTimer); $("fortune-stage").classList.remove("drawing");
    $("fortune-dialog").classList.remove("secret"); $("fortune-button").disabled = false;
    $("fortune-button").textContent = t("fortune.draw"); $("fortune-rank").hidden = true; $("fortune-rarity").hidden = true;
    $("fortune-result-title").textContent = t("fortune.initialTitle"); $("fortune-result-body").textContent = t("fortune.initialBody");
  });
  const positions = [[17, 28], [63, 13], [38, 38], [10, 44], [65, 39]];
  $("catch-star").addEventListener("click", () => {
    if (stars >= 5) return;
    stars++; $("star-progress").textContent = `${stars} / 5`; $("star-cheer").textContent = t(`star.cheer.${stars}`);
    if (stars === 5) {
      $("catch-star").hidden = true; $("star-progress").closest(".star-board").classList.add("complete");
      $("star-result").textContent = t("star.finish"); $("star-reset").textContent = t("star.again");
      collectStamp("star"); $("star-reset").focus({ preventScroll: true });
    } else { $("catch-star").style.left = `${positions[stars][0]}%`; $("catch-star").style.top = `${positions[stars][1]}%`; }
  });
  $("star-reset").addEventListener("click", () => {
    stars = 0; $("star-progress").textContent = "0 / 5"; $("star-cheer").textContent = t("star.cheer.0");
    $("star-result").textContent = t("star.initial"); $("star-progress").closest(".star-board").classList.remove("complete");
    $("catch-star").hidden = false; $("catch-star").style.left = `${positions[0][0]}%`; $("catch-star").style.top = `${positions[0][1]}%`;
    $("catch-star").focus({ preventScroll: true });
  });
  $("parade-button").addEventListener("click", () => { if (passport.count() === stampKeys.length) openDialog("parade-dialog", $("parade-button")); });
  const demo = new URLSearchParams(window.location.search).get("demo") === "1";
  $("post-preparing").hidden = demo || window.NengaAPI.isConfigured();
  window.addEventListener("park:content", updateStamps);
  window.addEventListener("park:stamps", updateStamps); updateStamps();
  function revealComicEntry() {
    if (window.location.hash === "#comic") $("comic-entry").open = true;
  }
  window.addEventListener("hashchange", revealComicEntry);
  revealComicEntry();
})();
