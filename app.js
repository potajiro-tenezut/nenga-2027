(() => {
  "use strict";
  const config = window.NENGA_CONFIG || {};
  const demo = new URLSearchParams(window.location.search).get("demo") === "1";
  const form = document.getElementById("message-form");
  const input = document.getElementById("recipient-id");
  const button = document.getElementById("submit-button");
  const status = document.getElementById("status");
  const message = document.getElementById("message");
  const name = document.getElementById("recipient-name");
  const body = document.getElementById("message-body");
  let activeRequest = null;

  document.getElementById("year").textContent = config.year || "";
  document.getElementById("greeting").textContent = config.greeting || "";
  document.getElementById("demo-banner").hidden = !demo;
  if (demo) document.getElementById("id-hint").textContent = "サンプルID：DEMO-2027（本番のAPIには接続しません）";

  function normalizeId(value) {
    return String(value).normalize("NFKC").toUpperCase().replace(/[\s\-‐‑‒–—―−ー]/g, "");
  }

  function hideMessage() {
    message.hidden = true;
    name.textContent = "";
    body.textContent = "";
  }

  function clearView() {
    if (activeRequest) activeRequest.abort();
    activeRequest = null;
    hideMessage();
    input.value = "";
    input.removeAttribute("aria-invalid");
    status.textContent = "";
    button.disabled = false;
    button.textContent = "メッセージを開く ↗";
    form.setAttribute("aria-busy", "false");
  }

  document.getElementById("close-message").addEventListener("click", () => {
    clearView();
    input.focus();
  });
  input.addEventListener("input", () => {
    hideMessage();
    input.removeAttribute("aria-invalid");
    status.textContent = "";
    if (activeRequest) activeRequest.abort();
  });
  // 戻る・進むで復元されたときやタブを隠したときにも、個別メッセージを残さない。
  window.addEventListener("pagehide", clearView);
  window.addEventListener("pageshow", clearView);
  document.getElementById("post-dialog").addEventListener("close", clearView);
  document.addEventListener("visibilitychange", () => { if (document.hidden) clearView(); });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (activeRequest) activeRequest.abort();
    const controller = new AbortController();
    activeRequest = controller;
    const id = normalizeId(input.value);
    hideMessage();
    status.textContent = "";
    input.removeAttribute("aria-invalid");

    if (!/^[A-Z0-9]{8,32}$/.test(id)) {
      input.setAttribute("aria-invalid", "true");
      status.textContent = "年賀状のIDを確認してください。英数字8〜32文字で入力できます。";
      input.focus();
      activeRequest = null;
      return;
    }

    const endpoint = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/;
    if (!demo && !endpoint.test(config.apiUrl || "")) {
      status.textContent = "ただいま準備中です。少し時間をおいて、もう一度お試しください。";
      activeRequest = null;
      return;
    }

    button.disabled = true;
    button.textContent = "メッセージを探しています…";
    form.setAttribute("aria-busy", "true");
    status.textContent = "読み込み中です。少しお待ちください。";
    let timedOut = false;
    const timeout = window.setTimeout(() => { timedOut = true; controller.abort(); }, 25000);

    try {
      let data;
      if (demo) {
        data = id === "DEMO2027"
          ? { ok: true, recipient: "サンプルさん", message: "年賀状を見てくれてありがとう。\nこれは画面を確認するためのサンプルメッセージです。\n今年も、一緒に楽しい時間を過ごせますように。" }
          : { ok: false, error: "NOT_FOUND" };
      } else {
        const url = new URL(config.apiUrl);
        url.searchParams.set("id", id);
        url.searchParams.set("_", String(Date.now()));
        // カスタムヘッダーを付けず、GAS Content Serviceのリダイレクトを追う。
        const response = await fetch(url, {
          method: "GET", mode: "cors", credentials: "omit", redirect: "follow",
          cache: "no-store", referrerPolicy: "no-referrer", signal: controller.signal,
        });
        if (!response.ok) throw new Error("Request failed");
        data = await response.json();
      }
      if (controller.signal.aborted || activeRequest !== controller) return;
      if (data && data.ok === false && ["INVALID_ID", "NOT_FOUND"].includes(data.error)) {
        input.setAttribute("aria-invalid", "true");
        status.textContent = "メッセージが見つかりませんでした。年賀状のIDをもう一度確認してください。";
        input.focus();
        return;
      }
      if (!data || data.ok !== true || typeof data.recipient !== "string" ||
          typeof data.message !== "string" || !data.message.trim()) throw new Error("Invalid response");
      // シートの内容はHTMLとして解釈しない。
      name.textContent = data.recipient;
      body.textContent = data.message;
      message.hidden = false;
      input.value = "";
      status.textContent = "あなたへのメッセージが届きました。";
      message.focus();
    } catch (error) {
      if (activeRequest !== controller) return;
      if (error.name === "AbortError" && !timedOut) return;
      status.textContent = timedOut
        ? "読み込みに時間がかかっています。少し待ってから、もう一度お試しください。"
        : "メッセージを取得できませんでした。通信環境を確認して、もう一度お試しください。";
    } finally {
      window.clearTimeout(timeout);
      if (activeRequest === controller) {
        activeRequest = null;
        button.disabled = false;
        button.textContent = "メッセージを開く ↗";
        form.setAttribute("aria-busy", "false");
      }
    }
  });
})();
