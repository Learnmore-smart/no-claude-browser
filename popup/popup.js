/* Popup logic: ruleset toggles + per-tab policy summary. */

function yesNo(el, value) {
  el.textContent = value === true ? 'yes' : value === false ? 'no' : 'unknown';
  el.className = value === true ? 'yes' : 'no';
}

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const defaults = { extended: false, social: false };
  const stored = await chrome.storage.local.get(defaults);

  const extToggle = document.getElementById('toggle-extended');
  const socialToggle = document.getElementById('toggle-social');
  extToggle.checked = !!stored.extended;
  socialToggle.checked = !!stored.social;

  async function applyRulesets() {
    await chrome.declarativeNetRequest.updateEnabledRulesets({
      enableRulesetIds: extToggle.checked ? ['extended'] : [],
      disableRulesetIds: extToggle.checked ? [] : ['extended'],
    });
  }

  extToggle.addEventListener('change', async () => {
    await chrome.storage.local.set({ extended: extToggle.checked });
    await applyRulesets();
  });
  socialToggle.addEventListener('change', async () => {
    await chrome.storage.local.set({ social: socialToggle.checked });
  });

  // reflect persisted extended state in the ruleset engine
  await applyRulesets();

  if (tab) {
    const key = `policy:${tab.id}`;
    const session = await chrome.storage.session.get(key);
    const policy = session[key];
    yesNo(document.getElementById('p-mitna'), policy ? (policy.mitna || policy.mitnc) : null);
    yesNo(document.getElementById('p-tdm'), policy ? policy.tdmReserved : null);
    yesNo(document.getElementById('p-noai'), policy ? policy.noai : null);
  }
}

document.addEventListener('DOMContentLoaded', init);
