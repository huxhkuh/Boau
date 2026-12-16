(() => {
  "use strict";

  const key = "boau.contact.entry.v1";
  const tags = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];
  const params = new URLSearchParams(location.search);
  const page = /^\/(?:index|about|pricing|projects|process|privacy)\.html$/.test(location.pathname)
    ? location.pathname : "/";
  let ref;
  try {
    ref = new URL(document.referrer);
    if (!["http:", "https:"].includes(ref.protocol)) ref = null;
  } catch { /* No usable referrer. */ }

  const internal = ref?.origin === location.origin;
  const entry = {
    landing_page: page,
    referrer_host: internal ? "" : ref?.hostname || "",
    at: Date.now()
  };
  for (const tag of tags) {
    const value = params.get(tag);
    if (value && /^[\p{L}\p{N}_ .-]{1,64}$/u.test(value)) entry[tag] = value.trim();
  }

  // Carry the entry only on internal hops. A new external or unknown arrival
  // must never inherit a previous campaign in the same tab.
  try {
    if (internal && !tags.some(tag => entry[tag])) {
      const previous = JSON.parse(sessionStorage.getItem(key) || "null");
      const age = Date.now() - previous?.at;
      if (age >= 0 && age < 30 * 60 * 1000) Object.assign(entry, previous);
    }
    sessionStorage.setItem(key, JSON.stringify(entry));
  } catch { /* Storage disabled: keep the current page's evidence. */ }

  document.getElementById("contact-form")?.addEventListener("formdata", ({ formData }) => {
    formData.set("form_page", page);
    formData.set("landing_page", entry.landing_page);
    formData.set("referrer_host", entry.referrer_host || "unknown");
    for (const tag of tags) {
      if (entry[tag]) formData.set(tag, entry[tag]);
    }
    formData.set("attribution_status", entry.utm_source || entry.referrer_host ? "unverified" : "unknown");
  });
})();
