// This is the public page ID for the Common Good connector, never a bearer key.
// The receiving service verifies the requesting site's origin.
const id = "ac8b68de6a665648";
const production = "https://agent-lead-charity.vercel.app";
const sources =
  /^(?:(?:www\.)?(?:google\.(?:com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})|bing\.com|duckduckgo\.com|yahoo\.com|ecosia\.org|qwant\.com|yandex\.(?:com|ru)|kagi\.com|baidu\.com|startpage\.com|chatgpt\.com|perplexity\.ai|claude\.ai|grok\.com|linkedin\.com|reddit\.com|x\.com|facebook\.com|instagram\.com|youtube\.com|tiktok\.com)|search\.(?:brave|yahoo)\.com|chat\.openai\.com|gemini\.google\.com|copilot\.microsoft\.com|mail\.google\.com|t\.co|com\.google\.android\.googlequicksearchbox)$/i;
const campaigns = new Set([
  "google",
  "bing",
  "duckduckgo",
  "newsletter",
  "linkedin",
  "pba-check",
]);
const automated =
  /bot\b|crawler|spider|headless|lighthouse|playwright|pagespeed|google-inspectiontool|preview|uptime|scraper|vercel-screenshot/i;

export function trafficEvent(url, from, nav, kind = "view") {
  if (
    url.origin !== production ||
    nav.webdriver ||
    nav.globalPrivacyControl ||
    nav.doNotTrack === "1" ||
    automated.test(nav.userAgent)
  )
    return null;
  if (
    !["view", "form"].includes(kind) ||
    !/^\/(?:usaid|reports\/[a-z0-9-]+)?$/.test(url.pathname) ||
    /^#ticket\//.test(url.hash)
  )
    return null;
  const q = url.searchParams;
  if (q.has("pba-probe") || q.has("internal") || q.has("pba-connect"))
    return null;
  // Keep only known sources and the presence of an ad tag. Never forward a
  // search query, click ID, URL fragment, survey response or form field.
  const tags = new URLSearchParams();
  const tag = (q.get("utm_source") || "").toLowerCase();
  const medium = (q.get("utm_medium") || "").toLowerCase();
  const paid = /^(?:paid|cpc|ppc|display|cpm)/.test(medium);
  const ad = ["gclid", "gbraid", "wbraid", "msclkid"].find((key) => q.has(key));
  if (ad) tags.set(ad, "1");
  if (paid) tags.set("utm_medium", "paid");
  else if (/^e-?mail$/.test(medium)) tags.set("utm_medium", "email");
  if (campaigns.has(tag) || sources.test(tag)) tags.set("utm_source", tag);
  let referrer = "";
  if (from) {
    try {
      const ref = new URL(from);
      if (ref.origin !== url.origin) {
        if (sources.test(ref.hostname) && tag !== "pba-check")
          referrer = "https://" + ref.hostname + "/";
        else if (!tags.has("utm_source")) tags.set("utm_source", "referral");
      }
    } catch {}
  }
  return {
    id,
    kind,
    path: url.pathname + (tags.size ? "?" + tags : ""),
    referrer,
  };
}

export function recordTraffic(kind) {
  try {
    const body = trafficEvent(
      new URL(location.href),
      document.referrer,
      navigator,
      kind,
    );
    if (!body) return;
    void fetch("https://pickedbyagents.com/connect-api/e", {
      method: "POST",
      mode: "no-cors",
      credentials: "omit",
      referrerPolicy: "origin",
      keepalive: true,
      body: JSON.stringify(body),
    }).catch(() => {});
  } catch {
    // Analytics must never interfere with reading or subscribing.
  }
}
