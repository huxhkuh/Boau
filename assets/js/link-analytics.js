/* Click intent, not completed conversions. Existing GA4 config handles page views. */
(() => {
  const hosts = new Set(['boau.click', 'www.boau.click']);
  if (!hosts.has(window.location.hostname) || window.__boauLinkAnalytics) return;
  window.__boauLinkAnalytics = true;
  function track(event) {
    if (!event.isTrusted || event.defaultPrevented || (event.type === 'auxclick' && event.button !== 1)) return;
    const anchor = event.target?.closest?.('a[href]');
    if (!anchor || anchor.hasAttribute('download')) return;
    let target;
    try { target = new URL(anchor.href, window.location.href); } catch { return; }
    if (!['https:', 'http:'].includes(target.protocol) || target.username || target.password) return;
    const internal = hosts.has(target.hostname);
    const source = window.location.pathname;
    // Only predefined contact anchor is reported; never collect arbitrary fragments, URLs with query or text.
    const contact = internal && target.hash === '#contact';
    window.gtag?.('event', 'boau_link_click', {
      send_to: 'G-P3NSV9BE8Y',
      link_domain: target.hostname,
      link_kind: contact ? 'contact_cta' : internal ? 'internal' : 'external',
      destination: internal ? (contact ? '/#contact' : target.pathname) : target.hostname,
      source_path: source,
      transport_type: 'beacon',
    });
  }
  document.addEventListener('click', track, true);
  document.addEventListener('auxclick', track, true);
})();
