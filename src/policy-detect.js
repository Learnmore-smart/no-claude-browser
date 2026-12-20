/**
 * MITNA / no-Anthropic policy detection, pure and dependency-free.
 * Loaded both as a classic content script in the extension (attaches to
 * globalThis.PolicyDetect) and imported in Node for tests (same global).
 */

(function attachPolicyDetect(global) {
  const MITNA_RE = /mitna-?1\.0|licenseref-mitna/i;
  const MITNC_RE = /mitnc-?1\.0|licenseref-mitnc/i;
  const NO_ANTHROPIC_RE = /no[\s-]?anthropic/i;

  /**
   * Detect policy signals from raw HTML source.
   * @param {string} html
   * @returns {{mitna: boolean, mitnc: boolean, noAnthropic: boolean, tdmReserved: boolean, noai: boolean, signals: string[]}}
   */
  function detectFromHtml(html) {
    const src = String(html || '');
    const signals = [];

    const mitna = MITNA_RE.test(src);
    if (mitna) signals.push('mitna-license-reference');
    const mitnc = !mitna && MITNC_RE.test(src);
    if (mitnc) signals.push('mitnc-license-reference');
    const noAnthropic = NO_ANTHROPIC_RE.test(src);
    if (noAnthropic) signals.push('no-anthropic-notice');

    const metaTdm = /<meta[^>]+name=["']tdm-reservation["'][^>]*>/i.test(src);
    if (metaTdm) signals.push('meta-tdm-reservation');

    const robotsMeta = /<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*\bnoai\b/i.test(src);
    if (robotsMeta) signals.push('meta-robots-noai');

    return {
      mitna,
      mitnc,
      noAnthropic,
      tdmReserved: metaTdm,
      noai: robotsMeta,
      signals,
    };
  }

  /**
   * Detect policy signals from a live document (content script usage).
   * @param {Document} doc
   */
  function detectFromDocument(doc) {
    const html = doc.documentElement ? doc.documentElement.outerHTML.slice(0, 200000) : '';
    const result = detectFromHtml(html);

    const licenseLink = doc.querySelector('link[rel="license"]');
    if (licenseLink && /mitna/i.test(licenseLink.href || '')) {
      result.mitna = true;
      if (!result.signals.includes('link-rel-license')) result.signals.push('link-rel-license');
    }
    return result;
  }

  /**
   * Summarize detection into a short badge label.
   * @returns {'MITNA' | 'NO-AI' | null}
   */
  function badgeLabel(result) {
    if (!result) return null;
    if (result.mitna || result.mitnc) return 'MITNA';
    if (result.noAnthropic || result.tdmReserved || result.noai) return 'NO-AI';
    return null;
  }

  global.PolicyDetect = { detectFromHtml, detectFromDocument, badgeLabel };
})(typeof self !== 'undefined' ? self : globalThis);
