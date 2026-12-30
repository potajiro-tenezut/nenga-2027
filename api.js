(() => {
  "use strict";
  class ApiError extends Error {
    constructor(code) { super(code); this.name = "ApiError"; this.code = code; }
  }
  function endpoint() {
    const configured = (window.NENGA_CONFIG || {}).apiUrl || "";
    if (!configured) throw new ApiError("NOT_CONFIGURED");
    let url;
    try { url = new URL(configured, window.location.href); } catch { throw new ApiError("NOT_CONFIGURED"); }
    const gas = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url.href);
    // 手元の検証サーバーのみ。同じオリジンの /api 以外へは送らない。
    const local = ["127.0.0.1", "localhost"].includes(window.location.hostname) &&
      url.origin === window.location.origin && url.pathname === "/api" && !url.search;
    if (!gas && !local) throw new ApiError("NOT_CONFIGURED");
    return url;
  }
  async function request(action, payload = {}, { signal, timeoutMs = 25000 } = {}) {
    const url = endpoint();
    const controller = new AbortController();
    const abort = () => controller.abort();
    if (signal?.aborted) controller.abort();
    signal?.addEventListener("abort", abort, { once: true });
    let timedOut = false;
    const timeout = window.setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
    try {
      const options = { mode: "cors", credentials: "omit", redirect: "follow", cache: "no-store",
        referrerPolicy: "no-referrer", signal: controller.signal };
      if (action === "content") {
        url.searchParams.set("action", "content");
        url.searchParams.set("_", String(Date.now()));
        options.method = "GET";
      } else {
        options.method = "POST";
        options.headers = { "Content-Type": "text/plain;charset=UTF-8" };
        options.body = JSON.stringify({ ...payload, action });
      }
      const response = await fetch(url, options);
      if (!response.ok) throw new ApiError("NETWORK");
      const data = await response.json();
      if (!data || data.apiVersion !== 2 || typeof data.ok !== "boolean") throw new ApiError("INVALID_RESPONSE");
      if (!data.ok) throw new ApiError(typeof data.error === "string" ? data.error : "UNAVAILABLE");
      return data;
    } catch (error) {
      if (error.name === "AbortError") throw new ApiError(timedOut ? "TIMEOUT" : "ABORTED");
      if (error instanceof ApiError) throw error;
      throw new ApiError("NETWORK");
    } finally {
      window.clearTimeout(timeout);
      signal?.removeEventListener("abort", abort);
    }
  }
  function isConfigured() { try { endpoint(); return true; } catch { return false; } }
  window.NengaAPI = Object.freeze({ request, isConfigured, ApiError });
})();
