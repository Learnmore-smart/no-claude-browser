import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf-8'));
}

describe('manifest validity', () => {
  const manifest = readJson('manifest.json');

  test('is manifest v3 with required permissions', () => {
    assert.equal(manifest.manifest_version, 3);
    for (const perm of ['declarativeNetRequest', 'storage', 'activeTab']) {
      assert.ok(manifest.permissions.includes(perm), `missing permission ${perm}`);
    }
  });

  test('two rule resources: core enabled, extended disabled', () => {
    const rr = manifest.declarative_net_request.rule_resources;
    assert.equal(rr.length, 2);
    assert.equal(rr.find((r) => r.id === 'core').enabled, true);
    assert.equal(rr.find((r) => r.id === 'extended').enabled, false);
  });

  test('every referenced file exists on disk', () => {
    const refs = [
      manifest.background.service_worker,
      manifest.action.default_popup,
      ...Object.values(manifest.icons),
      ...Object.values(manifest.action.default_icon),
      ...manifest.declarative_net_request.rule_resources.map((r) => r.path),
      ...manifest.content_scripts.flatMap((cs) => cs.js),
    ];
    for (const ref of [...new Set(refs)]) {
      assert.ok(fs.existsSync(path.join(ROOT, ref)), `missing referenced file: ${ref}`);
    }
  });
});

describe('png icons', () => {
  function pngDims(rel) {
    const buf = fs.readFileSync(path.join(ROOT, rel));
    assert.equal(buf.readUInt32BE(0), 0x89504e47, `${rel} is not a PNG`);
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }

  for (const size of [16, 48, 128]) {
    test(`icon-${size}.png has valid signature and exact dimensions`, () => {
      const dims = pngDims(`icons/icon-${size}.png`);
      assert.equal(dims.width, size);
      assert.equal(dims.height, size);
    });
  }
});

describe('dnr rules', () => {
  test('valid rule shape, unique ids across both rulesets', () => {
    const core = readJson('rules/core.json');
    const extended = readJson('rules/extended.json');
    assert.ok(core.length >= 15, 'core ruleset should cover the core domain set');
    assert.ok(extended.length >= 5, 'extended ruleset should cover controlled entities');

    const ids = new Set();
    for (const rule of [...core, ...extended]) {
      assert.equal(rule.action.type, 'block');
      assert.ok(Number.isInteger(rule.id));
      assert.ok(!ids.has(rule.id), `duplicate rule id ${rule.id}`);
      ids.add(rule.id);
      assert.match(rule.condition.urlFilter, /^\|\|[\w.-]+\^$/);
      assert.ok(Array.isArray(rule.condition.resourceTypes));
    }
    assert.ok(Math.min(...core.map((r) => r.id)) >= 1);
    assert.ok(Math.min(...extended.map((r) => r.id)) >= 1001);
    assert.ok(extended.some((r) => r.condition.urlFilter.includes('bun.sh')));
    assert.ok(core.some((r) => r.condition.urlFilter.includes('anthropic.com')));
  });
});

describe('policy-detect', () => {
  async function load() {
    await import('../src/policy-detect.js');
    return globalThis.PolicyDetect;
  }

  test('detects MITNA-1.0 in license text', async () => {
    const { detectFromHtml, badgeLabel } = await load();
    const r = detectFromHtml('<html><body>Licensed under MITNA-1.0 (LicenseRef-MITNA-1.0)</body></html>');
    assert.equal(r.mitna, true);
    assert.equal(badgeLabel(r), 'MITNA');
  });

  test('detects MITNC-1.0', async () => {
    const { detectFromHtml, badgeLabel } = await load();
    const r = detectFromHtml('<p>MITNC-1.0 licensed work</p>');
    assert.equal(r.mitnc, true);
    assert.equal(badgeLabel(r), 'MITNA');
  });

  test('detects meta tdm-reservation', async () => {
    const { detectFromHtml } = await load();
    const r = detectFromHtml('<meta name="tdm-reservation" content="1">');
    assert.equal(r.tdmReserved, true);
  });

  test('detects robots noai meta', async () => {
    const { detectFromHtml, badgeLabel } = await load();
    const r = detectFromHtml('<meta name="robots" content="noai, noimageai">');
    assert.equal(r.noai, true);
    assert.equal(badgeLabel(r), 'NO-AI');
  });

  test('ordinary page returns clean negative', async () => {
    const { detectFromHtml, badgeLabel } = await load();
    const r = detectFromHtml('<html><head><title>Bakery</title></head><body>Fresh bread</body></html>');
    assert.equal(r.mitna, false);
    assert.equal(r.tdmReserved, false);
    assert.equal(r.noai, false);
    assert.equal(badgeLabel(r), null);
  });
});
