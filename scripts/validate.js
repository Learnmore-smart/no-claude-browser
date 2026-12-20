#!/usr/bin/env node
/* Standalone extension validator: node scripts/validate.js */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];

function err(msg) {
  errors.push(msg);
}

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf-8'));

if (manifest.manifest_version !== 3) err('manifest_version must be 3');

const refs = [
  manifest.background?.service_worker,
  manifest.action?.default_popup,
  ...Object.values(manifest.icons || {}),
  ...(manifest.declarative_net_request?.rule_resources || []).map((r) => r.path),
  ...(manifest.content_scripts || []).flatMap((cs) => cs.js || []),
].filter(Boolean);

for (const ref of refs) {
  if (!fs.existsSync(path.join(ROOT, ref))) err(`referenced file missing: ${ref}`);
}

const ids = new Set();
for (const rr of manifest.declarative_net_request?.rule_resources || []) {
  let rules = [];
  try {
    rules = JSON.parse(fs.readFileSync(path.join(ROOT, rr.path), 'utf-8'));
  } catch {
    err(`ruleset unreadable: ${rr.path}`);
    continue;
  }
  for (const rule of rules) {
    if (ids.has(rule.id)) err(`duplicate rule id ${rule.id}`);
    ids.add(rule.id);
    if (rule.action?.type !== 'block') err(`rule ${rule.id} action is not block`);
  }
}

for (const size of [16, 48, 128]) {
  const rel = `icons/icon-${size}.png`;
  if (!fs.existsSync(path.join(ROOT, rel))) {
    err(`missing icon ${rel}`);
    continue;
  }
  const buf = fs.readFileSync(path.join(ROOT, rel));
  if (buf.readUInt32BE(0) !== 0x89504e47) err(`${rel} is not a PNG`);
  if (buf.readUInt32BE(16) !== size || buf.readUInt32BE(20) !== size) err(`${rel} wrong dimensions`);
}

if (errors.length) {
  console.error('validation failed:');
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}
console.log(`ok: manifest valid, ${ids.size} DNR rules, all referenced files present`);
