import { retryAfterSeconds } from "./retryPolicy.js";

const SENSITIVE_PARAMS = new Set([
  "api_key", "access_token", "token", "password", "secret",
  "auth", "client_secret", "key",
]);

function sanitizeUrl(url) {
  try {
    const parsed = new URL(url);
    for (const key of parsed.searchParams.keys()) {
      if (SENSITIVE_PARAMS.has(key.toLowerCase())) {
        parsed.searchParams.set(key, "[REDACTED]");
      }
    }
    return parsed.toString();
  } catch {
    return "[unparseable URL]";
  }
}

// Transient undici error codes that are worth retrying once.
const RETRYABLE_CODES = new Set(["UND_ERR_CONNECT_TIMEOUT", "UND_ERR_SOCKET"]);

/**
 * Wraps fetch() in a try/catch to handle network-level failures (e.g. DNS
 * errors, connection timeouts). Returns the Response on success, or null if
 * the request could not be made at all. Callers should still check
 * response.ok for non-2xx HTTP status codes.
 */
export async function safeFetch(url, options) {
  const method = (options?.method ?? "GET").toUpperCase();
  const canRetry = (method === "GET" || method === "HEAD") && options?.body == null;

  for (let attempt = 0; attempt < 2; attempt++) {
    let res;
    try {
      res = await fetch(url, options);
    } catch (err) {
      if (canRetry && attempt === 0 && RETRYABLE_CODES.has(err.cause?.code)) {
        console.warn(
          `[safeFetch] Retrying after ${err.cause?.code} fetching ${sanitizeUrl(url)}`,
        );
        await new Promise((r) => setTimeout(r, 500));
        continue;
      }
      // Log the original network-level error so it appears in Sentry/CloudWatch.
      console.error(
        `[safeFetch] Network error fetching ${sanitizeUrl(url)}:`,
        err,
      );
      return null;
    }
    // Retry once on 503 — transient upstream unavailability during deploys.
    // 1500ms is intentional: it aligns with the ALB slow-start ramp so the
    // second attempt lands after new tasks have begun warming up.
    if (canRetry && attempt === 0 && res.status === 503) {
      console.warn(`[safeFetch] Retrying after 503 from ${sanitizeUrl(url)}`);
      // Consume the body so the underlying connection is released back to the
      // Undici pool before we wait and retry.
      try {
        await res.body?.cancel?.();
      } catch {
        // Ignore cancellation failures; retry should proceed.
      }
      await new Promise((r) => setTimeout(r, 1500));
      continue;
    }
    return res;
  }
  // Defensive fallback — unreachable: every loop iteration either returns or
  // continues, so the loop always exits via return.
  return null;
}

/**
 * Returns true when a safeFetch result indicates a temporary upstream
 * unavailability: either a network failure (null) or any 5xx response.
 *
 * @param {Response|null} fetchRes - return value of safeFetch
 * @returns {boolean}
 */
export function isUpstreamUnavailable(fetchRes) {
  return !fetchRes || fetchRes.status >= 500;
}

/** Cancels open fetch bodies */
export async function cancelBodies(...fetchResponses) {
  await Promise.allSettled(fetchResponses.map((r) => r?.body?.cancel?.()));
}

/** True for a fetch timeout or connection error */
export function isNetworkError(err) {
  return (
    err.name === "AbortError" ||
    (err instanceof TypeError && err.cause != null)
  );
}

/**
 * Sets 503 + Retry-After
 * Cancels fetch bodies
 * Logs a "[load-shed]" line
 * Returns the Retry-After seconds
 *
 * @param {import('http').ServerResponse} res
 * @param {...(Response|null|undefined)} fetchResponses - the first is logged; pass null for a network failure
 * @returns {Promise<number>}
 */
export async function markUpstreamUnavailable(res, ...fetchResponses) {
  await cancelBodies(...fetchResponses);
  const retryAfter = retryAfterSeconds();
  res.statusCode = 503;
  res.setHeader("Retry-After", String(retryAfter));
  const [first] = fetchResponses;
  let upstream = "-";
  if (first === null) upstream = "network";
  else if (first) upstream = first.status;
  const path = res.req.url.split("?")[0];
  console.warn(
    `[load-shed] 503 ${res.req.method} ${path} upstream=${upstream} retry-after=${retryAfter}`,
  );
  return retryAfter;
}

/**
 * Wraps Response.json() in a try/catch. Returns the parsed JSON on success, or
 * null if the body is not valid JSON (e.g. an HTML error page returned by an
 * upstream in a degraded state).
 *
 * @param {Response} res
 * @returns {Promise<*|null>}
 */
export async function safeJson(res) {
  try {
    return await res.json();
  } catch (err) {
    console.warn(
      `[safeFetch] Response body is not valid JSON (Content-Type: ${res.headers?.get("content-type") ?? "unknown"}, status: ${res.status}):`,
      err.message,
    );
    return null;
  }
}
