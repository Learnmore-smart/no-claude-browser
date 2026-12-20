/* Service worker: badge management, blocked-request counting, ruleset toggles. */

const blockedCounts = new Map();

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (!msg || typeof msg !== 'object') return;
  if (msg.type === 'policy-detect' && sender.tab) {
    const tabId = sender.tab.id;
    const label = msg.label || '';
    chrome.action.setBadgeText({ tabId, text: label });
    chrome.action.setBadgeBackgroundColor({ tabId, color: label === 'MITNA' ? '#E11D48' : '#09090B' });
    if (msg.result) {
      chrome.storage.session.set({ [`policy:${tabId}`]: { ...msg.result, url: msg.url } });
    }
  }
  if (msg.type === 'get-state') {
    // popup polls via chrome.storage directly; this path is a fallback no-op
  }
});

chrome.declarativeNetRequest.onRuleMatchedDebug?.addListener((info) => {
  const tabId = info.request?.tabId;
  if (typeof tabId !== 'number' || tabId < 0) return;
  blockedCounts.set(tabId, (blockedCounts.get(tabId) || 0) + 1);
});

chrome.webNavigation?.onCommitted?.addListener?.((details) => {
  if (details.frameId === 0) {
    blockedCounts.delete(details.tabId);
    chrome.action.setBadgeText({ tabId: details.tabId, text: '' });
  }
});

chrome.tabs?.onRemoved?.addListener?.((tabId) => {
  blockedCounts.delete(tabId);
});
