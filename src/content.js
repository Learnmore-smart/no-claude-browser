/* Content script: detect MITNA / no-Anthropic policy signals on the page
   and report them to the service worker for the toolbar badge. */
(function () {
  if (typeof PolicyDetect === 'undefined') return;
  try {
    const result = PolicyDetect.detectFromDocument(document);
    const label = PolicyDetect.badgeLabel(result);
    chrome.runtime.sendMessage({
      type: 'policy-detect',
      result,
      label,
      url: location.href,
    });
  } catch {
    // detection is best-effort; never break the host page
  }
})();
