(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stampNames = { wheel: "観覧車", star: "星あつめ", post: "ポスト" };
  const storageKey = "poru-park-2027-stamps-v1";
  let saved = [];
  try { saved = JSON.parse(window.localStorage.getItem(storageKey) || "[]"); } catch { /* 保存できなくても遊べる */ }
  const stamps = new Set(Array.isArray(saved) ? saved.filter((key) => Object.hasOwn(stampNames, key)) : []);
  const dialogOpeners = new WeakMap();
  let confettiTimer;
  let rideTimer;
  let rideNumber = 0;
  let stars = 0;

  function updateStamps() {
    document.querySelectorAll("[data-stamp]").forEach((element) => {
      const collected = stamps.has(element.dataset.stamp);
      element.classList.toggle("collected", collected);
      element.querySelector(".stamp-state").textContent = collected ? "あつめた！" : "まだ";
    });
    $("stamp-count").textContent = String(stamps.size);
    $("parade-button").disabled = stamps.size < 3;
    $("parade-button").textContent = stamps.size === 3 ? "✧ ちいさなパレードを開く" : `✧ パレードまで、あと${3 - stamps.size}つ`;
  }

  function celebrate() {
    const container = $("confetti");
    window.clearTimeout(confettiTimer);
    container.replaceChildren();
    if (reducedMotion.matches) return;
    const colors = ["#dc826b", "#e7bf67", "#75a795", "#92b9c5", "#e5a4a2"];
    for (let index = 0; index < 32; index++) {
      const piece = document.createElement("i");
      piece.className = "confetti-piece";
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.backgroundColor = colors[index % colors.length];
      piece.style.animationDelay = `${Math.random() * .45}s`;
      container.append(piece);
    }
    confettiTimer = window.setTimeout(() => container.replaceChildren(), 3400);
  }

  function collectStamp(key) {
    if (stamps.has(key)) return;
    stamps.add(key);
    try { window.localStorage.setItem(storageKey, JSON.stringify([...stamps])); } catch { /* プライベートブラウズ等にも対応 */ }
    updateStamps();
    $("stamp-status").textContent = `${stampNames[key]}のスタンプをあつめました。${stamps.size} / 3。${stamps.size === 3 ? "パレードが開きました！" : ""}`;
    celebrate();
  }

  function openDialog(id, trigger) {
    const dialog = $(id);
    if (!dialog || dialog.open) return;
    dialogOpeners.set(dialog, trigger);
    dialog.showModal();
    if (id === "post-dialog") collectStamp("post");
    if (id === "parade-dialog") celebrate();
  }

  document.querySelectorAll("[data-open]").forEach((button) => {
    button.addEventListener("click", () => openDialog(button.dataset.open, button));
  });
  document.querySelectorAll("[data-close]").forEach((button) => {
    button.addEventListener("click", () => button.closest("dialog").close());
  });
  document.querySelectorAll("dialog").forEach((dialog) => {
    dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener("close", () => {
      const opener = dialogOpeners.get(dialog);
      if (opener && opener.isConnected && !document.querySelector("dialog[open]")) {
        opener.focus({ preventScroll: true });
      }
      dialogOpeners.delete(dialog);
    });
  });
  $("enter-park").addEventListener("click", () => {
    $("entry-label").textContent = "ようこそ、パークへ！";
    $("attractions").scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth", block: "start" });
    celebrate();
  });

  const views = [
    ["寄り道の先に、いい出会い。", "いつもと違う道を歩いてみよう。\n気になっていたお店に、ふらっと入るのもいいね。"],
    ["のんびりだって、前に進んでる。", "観覧車も、急がずちゃんと一周するよ。\n今年は自分のペースを、ちょっと大切に。"],
    ["「やってみたい」を、ひとつ。", "大きな目標じゃなくても大丈夫。\n小さな好奇心が、きっと次の景色を連れてくる。"],
    ["いっしょに笑う時間を、たくさん。", "なんでもないおしゃべりが、いい一日のはじまり。\n会いたい人に、ひとこと送ってみよう。"],
    ["いつもの景色に、新しい発見。", "空の色、おいしいお茶、帰り道の花。\n小さな「いいな」を、たくさん見つける一年に。"],
  ];
  $("ride-button").addEventListener("click", () => {
    if ($("ride-button").disabled) return;
    $("ride-button").disabled = true;
    $("ride-button").textContent = "くるり、くるり。新しい景色へ…";
    $("wheel-result-title").textContent = "ゆっくり、空に近づいて。";
    $("wheel-result-body").textContent = "ぽるもいっしょに、ひと回り。";
    $("ride-wheel").classList.remove("is-riding");
    // 再乗車でもCSSアニメーションを初めから再生する。
    void $("ride-wheel").offsetWidth;
    $("ride-wheel").classList.add("is-riding");
    rideTimer = window.setTimeout(() => {
      const index = (rideNumber++ + Math.floor(Math.random() * (views.length - 1))) % views.length;
      $("wheel-result-title").textContent = views[index][0];
      $("wheel-result-body").textContent = views[index][1];
      $("ride-button").disabled = false;
      $("ride-button").textContent = "もうひと回り、のってみる ↻";
      collectStamp("wheel");
    }, reducedMotion.matches ? 150 : 3600);
  });
  $("wheel-dialog").addEventListener("close", () => {
    window.clearTimeout(rideTimer);
    $("ride-wheel").classList.remove("is-riding");
    $("ride-button").disabled = false;
    $("ride-button").textContent = "観覧車にのる ↗";
    $("wheel-result-title").textContent = "今年は、どんな景色が待っている？";
    $("wheel-result-body").textContent = "チケットは、あなたの好奇心。さあ、ひと回り。";
  });

  const positions = [[17, 28], [63, 13], [38, 38], [10, 44], [65, 39]];
  const cheers = ["最初のきらきら、見つけた？", "ひとつめ！いいスタート。", "ふたつめ。なんだか、うれしいね。", "みっつ！小さなしあわせ、増えてきた。", "よっつ。あとひとつ、見つかるかな。", "いつつ！きらりも、ぴかぴか。"];
  $("catch-star").addEventListener("click", () => {
    if (stars >= 5) return;
    stars++;
    $("star-progress").textContent = `${stars} / 5`;
    $("star-cheer").textContent = cheers[stars];
    if (stars === 5) {
      $("catch-star").hidden = true;
      $("star-progress").closest(".star-board").classList.add("complete");
      $("star-result").textContent = "5つのきらきら、あつまった！今年も小さな「うれしい」を、たくさん見つけよう。";
      $("star-reset").textContent = "もういちど、星をあつめる ↻";
      collectStamp("star");
      $("star-reset").focus({ preventScroll: true });
    } else {
      $("catch-star").style.left = `${positions[stars][0]}%`;
      $("catch-star").style.top = `${positions[stars][1]}%`;
    }
  });
  $("star-reset").addEventListener("click", () => {
    stars = 0;
    $("star-progress").textContent = "0 / 5";
    $("star-cheer").textContent = cheers[0];
    $("star-result").textContent = "星をタップすると、きらりがよろこびます。";
    $("star-progress").closest(".star-board").classList.remove("complete");
    $("catch-star").hidden = false;
    $("catch-star").style.left = `${positions[0][0]}%`;
    $("catch-star").style.top = `${positions[0][1]}%`;
    $("catch-star").focus({ preventScroll: true });
  });
  $("parade-button").addEventListener("click", () => {
    if (stamps.size === 3) openDialog("parade-dialog", $("parade-button"));
  });
  $("parade-year").textContent = (window.NENGA_CONFIG || {}).year || "2027";
  const demo = new URLSearchParams(window.location.search).get("demo") === "1";
  $("post-preparing").hidden = demo || !!(window.NENGA_CONFIG || {}).apiUrl;
  updateStamps();
})();
