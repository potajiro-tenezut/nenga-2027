(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const t = (key, variables) => window.ParkContent.text(key, variables);
  const demo = new URLSearchParams(window.location.search).get("demo") === "1";
  const input = $("recipient-id"), button = $("submit-button"), status = $("status"), message = $("message");
  let activeRequest = null;
  let session = null;
  let pendingReply = null;
  let demoRemaining = 3;
  $("demo-banner").hidden = !demo;
  if (demo) $("id-hint").textContent = "サンプルID：000002027。お手紙・返信はデモで、実際には送信・保存しません。";

  function normalizeId(value) { return String(value).normalize("NFKC").trim(); }
  function hideMessage() {
    message.hidden = true;
    $("recipient-name").textContent = "";
    $("message-body").textContent = "";
    $("reply-section").hidden = true;
    $("reply-text").value = "";
    $("reply-text").readOnly = false;
    $("reply-website").value = "";
    $("reply-status").textContent = "";
    $("reply-remaining").textContent = "";
    $("reply-count").textContent = "0 / 1,000";
    $("reply-button").disabled = false;
    $("reply-button").textContent = t("reply.send");
    $("reply-form").setAttribute("aria-busy", "false");
    session = null; pendingReply = null;
  }
  function clearView() {
    activeRequest?.abort(); activeRequest = null;
    hideMessage(); input.value = "";
    input.removeAttribute("aria-invalid"); status.textContent = "";
    button.disabled = false; button.textContent = t("post.open");
    $("message-form").setAttribute("aria-busy", "false");
  }
  function replyError(code) {
    const map = { TOKEN_EXPIRED: "expired", INVALID_TOKEN: "expired", NOT_FOUND: "expired", REPLY_LIMIT: "limit",
      COOLDOWN: "cooldown", DAILY_LIMIT: "busy", BUSY: "busy", RATE_LIMIT: "busy", INVALID_REPLY: "invalid",
      REPLIES_DISABLED: "disabled", PAYLOAD_CONFLICT: "conflict" };
    return t(`reply.${map[code] || "failed"}`);
  }
  function requestId() {
    if (typeof window.crypto?.randomUUID === "function") return window.crypto.randomUUID();
    const bytes = window.crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
  }
  $("close-message").addEventListener("click", () => { clearView(); input.focus(); });
  input.addEventListener("input", () => {
    activeRequest?.abort(); hideMessage(); input.removeAttribute("aria-invalid"); status.textContent = "";
  });
  window.addEventListener("pagehide", clearView);
  window.addEventListener("pageshow", clearView);
  $("post-dialog").addEventListener("close", clearView);
  document.addEventListener("visibilitychange", () => { if (document.hidden) clearView(); });
  $("message-form").addEventListener("submit", async (event) => {
    event.preventDefault(); activeRequest?.abort();
    const controller = new AbortController(); activeRequest = controller;
    const id = normalizeId(input.value);
    hideMessage(); status.textContent = ""; input.removeAttribute("aria-invalid");
    if (!/^[0-9]{9}$/.test(id)) {
      input.setAttribute("aria-invalid", "true"); status.textContent = t("post.invalid"); input.focus(); activeRequest = null; return;
    }
    if (id === "123456789") {
      clearView(); window.ParkPassport?.signOut();
      window.location.assign("./invitation.html"); return;
    }
    if (!demo && !window.NengaAPI.isConfigured()) { status.textContent = t("post.preparing"); activeRequest = null; return; }
    button.disabled = true; button.textContent = t("post.busy");
    $("message-form").setAttribute("aria-busy", "true"); status.textContent = t("post.loading");
    try {
      let data;
      if (demo) {
        if (id !== "000002027") throw new window.NengaAPI.ApiError("NOT_FOUND");
        data = { recipient: "サンプルさんへ", message: "年賀状を見てくれてありがとう。\nこれは画面確認用のお手紙です。\n今年も、たくさん笑って過ごせますように。", replyEnabled: demoRemaining > 0, replyRemaining: demoRemaining, replyToken: "demo-token" };
      } else data = await window.NengaAPI.request("message", { id }, { signal: controller.signal });
      if (controller.signal.aborted || activeRequest !== controller) return;
      if (typeof data.recipient !== "string" || typeof data.message !== "string" || !data.message.trim()) throw new Error("INVALID_RESPONSE");
      $("recipient-name").textContent = data.recipient; $("message-body").textContent = data.message;
      message.hidden = false; input.value = ""; status.textContent = t("post.received");
      if (data.replyEnabled === true && typeof data.replyToken === "string" && Number.isInteger(data.replyRemaining) && data.replyRemaining > 0) {
        session = { token: data.replyToken, remaining: data.replyRemaining };
        $("reply-section").hidden = false;
        $("reply-remaining").textContent = t("reply.remaining", { remaining: session.remaining });
      }
      window.ParkPassport?.authenticate(data.parkToken, demo);
      message.focus();
    } catch (error) {
      if (activeRequest !== controller || error.code === "ABORTED") return;
      if (["INVALID_ID", "NOT_FOUND"].includes(error.code)) {
        input.setAttribute("aria-invalid", "true"); status.textContent = t("post.notFound"); input.focus();
      } else status.textContent = t(error.code === "TIMEOUT" ? "post.timeout" : "post.unavailable");
    } finally {
      if (activeRequest === controller) {
        activeRequest = null; button.disabled = false; button.textContent = t("post.open"); $("message-form").setAttribute("aria-busy", "false");
      }
    }
  });
  $("reply-text").addEventListener("input", () => {
    $("reply-count").textContent = `${$("reply-text").value.length} / 1,000`;
    $("reply-status").textContent = "";
  });
  $("reply-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!session || $("reply-button").disabled) return;
    const text = $("reply-text").value.replace(/\r\n?/g, "\n").trim();
    if (!text || text.length > 1000 || /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text)) {
      $("reply-status").textContent = t("reply.invalid"); return;
    }
    const currentSession = session;
    const previous = pendingReply;
    if (!previous) pendingReply = { requestId: requestId(), text, unknown: false };
    if (pendingReply.text !== text) { $("reply-status").textContent = t("reply.conflict"); return; }
    const pending = pendingReply;
    const controller = new AbortController(); activeRequest = controller;
    $("reply-button").disabled = true; $("reply-button").textContent = t("reply.sending");
    $("reply-text").readOnly = true; $("reply-form").setAttribute("aria-busy", "true"); $("reply-status").textContent = "";
    try {
      let data;
      if (demo) { demoRemaining--; data = { saved: true, replyRemaining: demoRemaining }; }
      else {
        if (pending.unknown) {
          const result = await window.NengaAPI.request("replyStatus", { token: currentSession.token, requestId: pending.requestId }, { signal: controller.signal });
          if (result.saved === true && Number.isInteger(result.replyRemaining)) data = { saved: true, replyRemaining: result.replyRemaining };
          else if (result.saved !== false) throw new Error("INVALID_RESPONSE");
        }
        if (!data) data = await window.NengaAPI.request("reply", { token: currentSession.token, requestId: pending.requestId, text: pending.text, website: $("reply-website").value }, { signal: controller.signal });
      }
      if (controller.signal.aborted || session !== currentSession) return;
      if (data.saved !== true || !Number.isInteger(data.replyRemaining) || data.replyRemaining < 0) throw new Error("INVALID_RESPONSE");
      currentSession.remaining = data.replyRemaining;
      $("reply-text").value = ""; $("reply-count").textContent = "0 / 1,000";
      $("reply-status").textContent = demo ? "デモのお返事を受け取りました。実際には送信・保存していません。" : t("reply.received");
      $("reply-remaining").textContent = t("reply.remaining", { remaining: currentSession.remaining });
      pendingReply = null;
    } catch (error) {
      if (session !== currentSession || error.code === "ABORTED") return;
      // 通信エラーでは保存済みの可能性がある。内容とrequestIdを維持して明示的に再確認する。
      if (["NETWORK", "TIMEOUT", "INVALID_RESPONSE"].includes(error.code) || !error.code) {
        pending.unknown = true; $("reply-status").textContent = t("reply.unknown");
      } else {
        $("reply-status").textContent = replyError(error.code);
        pendingReply = null;
        if (["TOKEN_EXPIRED", "INVALID_TOKEN", "NOT_FOUND", "REPLY_LIMIT", "REPLIES_DISABLED"].includes(error.code)) currentSession.remaining = 0;
      }
    } finally {
      if (session === currentSession) {
        activeRequest = null;
        $("reply-text").readOnly = !!pendingReply?.unknown;
        $("reply-button").disabled = currentSession.remaining <= 0;
        $("reply-button").textContent = t(pendingReply?.unknown ? "reply.retry" : "reply.send");
        $("reply-form").setAttribute("aria-busy", "false");
      }
    }
  });
})();
