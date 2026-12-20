#!/usr/bin/env node
/**
 * make-shell.mjs — build a prospect demo shell from a JSON config, in one command.
 *
 *   node demo-shells/make-shell.mjs --vertical school --slug noor-prep \
 *        --name "مدرسة النور الإعدادية" --phone 01001234567 [--accent "#7c3a2d"] [--wait 240]
 *
 * It copies the template for the vertical into a new folder, fills config.json
 * (name, initials, accent, phone, whatsapp), commits, pushes, then waits until the
 * page is live and prints the URL and the elapsed time.
 *
 * Run it from anywhere inside the site repo (the folder that contains demo-shells/).
 */

import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = execSync('git rev-parse --show-toplevel', { cwd: HERE, encoding: 'utf8' }).trim();
const REMOTE = execSync('git remote get-url origin', { cwd: HERE, encoding: 'utf8' }).trim();
const m = REMOTE.match(/github\.com[:/]([^/]+)\/(.+?)(?:\.git)?$/);
if (!m) fail(`cannot read the GitHub repo from origin: ${REMOTE}`);
const [, OWNER, REPO_NAME] = m;
const SITE_ROOT = REPO_NAME.toLowerCase() === `${OWNER.toLowerCase()}.github.io`
  ? `https://${REPO_NAME}/`
  : `https://${OWNER}.github.io/${REPO_NAME}/`;
const PAGES_ROOT = SITE_ROOT.replace(/\/$/, '') + '/demo-shells';

const DEFAULTS = {
  gulf: { accent: '#0f5132' },
  egypt: { accent: '#b45309' },
  school: { accent: '#1e40af' }
};

function fail(msg) {
  console.error(`\n  ✖ ${msg}\n`);
  process.exit(1);
}

function parse(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) fail(`unexpected argument "${a}"`);
    const key = a.slice(2);
    const val = argv[i + 1];
    if (val == null || val.startsWith('--')) fail(`--${key} needs a value`);
    out[key] = val;
    i++;
  }
  return out;
}

const args = parse(process.argv.slice(2));

const vertical = args.vertical;
if (!DEFAULTS[vertical]) fail(`--vertical must be one of: ${Object.keys(DEFAULTS).join(', ')}`);

const slug = args.slug || '';
if (slug !== slug.toLowerCase()) {
  fail(`--slug must be lowercase: "${slug}" has capitals. Use "${slug.toLowerCase()}".`);
}
if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(slug)) {
  fail('--slug must be 2-41 chars of lowercase a-z, 0-9 and dashes (no spaces, underscores or Arabic)');
}

const name = (args.name || '').trim();
if (!name) fail('--name is required (the business or school name shown on the page)');

const digits = (v) => String(v || '').replace(/[^0-9]/g, '');
const isPlaceholder = (v) => {
  const d = digits(v);
  return !d || /^0*1?0*$/.test(d);
};

const needsPhone = vertical === 'egypt' || vertical === 'school';
const phone = digits(args.phone);
if (needsPhone) {
  if (!phone) fail('--phone is required: a demo cannot go out without a real number');
  if (phone.length < 8) fail('--phone looks too short');
  if (isPlaceholder(phone)) fail('--phone is a placeholder (all zeros). Pass the real number.');
} else if (phone && isPlaceholder(phone)) {
  fail('--phone is a placeholder (all zeros). Pass the real number or leave it out.');
}

const whatsapp = digits(args.whatsapp) || (phone.startsWith('0') ? '20' + phone.slice(1) : phone);
if (needsPhone && isPlaceholder(whatsapp)) fail('--whatsapp is a placeholder (all zeros). Pass the real number.');

const waitSeconds = Number(args.wait || 240);
if (!Number.isFinite(waitSeconds) || waitSeconds < 10) fail('--wait must be a number of seconds, 10 or more');

const accent = args.accent || DEFAULTS[vertical].accent;
if (!/^#[0-9a-f]{6}$/i.test(accent)) fail('--accent must be a hex colour such as #0f5132');

const target = path.join(HERE, slug);
if (fs.existsSync(target)) {
  fail(`folder demo-shells/${slug}/ already exists. Nothing was written. Pick another slug, or delete that folder yourself if it is the one you want to replace.`);
}

const words = name.split(/\s+/).filter(Boolean);
const initials = words.length > 1
  ? (words[0][0] + words[1][0])
  : (words[0] || '').slice(0, 2);

const t0 = Date.now();

// 1. copy the template (configs/ of the sample is not carried over)
fs.cpSync(path.join(HERE, vertical), target, {
  recursive: true,
  filter: (src) => !src.startsWith(path.join(HERE, vertical, 'configs'))
});

// 2. fill the config
const cfgPath = path.join(target, 'config.json');
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
cfg._note = `PROSPECT DEMO for ${name}. Sample items; replace with their own before sending.`;
cfg.name = name;
cfg.initials = initials;
cfg.accent = accent;
if (needsPhone) {
  cfg.phone = phone;
  cfg.whatsapp = whatsapp;
}
fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n');

// 3. commit and push
const git = (cmd) => execSync(`git ${cmd}`, { cwd: REPO, stdio: 'pipe', encoding: 'utf8' });
git(`add ${path.relative(REPO, target)}`);
git(`-c user.name="ZiadtahaM" -c user.email="ziadtaham@users.noreply.github.com" commit -q -m "add ${slug} shell (${vertical})"`);
git('push -q origin main');
const pushed = Date.now();

// 4. wait until Pages serves it
const url = `${PAGES_ROOT}/${slug}/`;
const cfgUrl = `${url}config.json`;
let live = false;
for (let i = 0; i < Math.ceil(waitSeconds / 5); i++) {
  try {
    const r = await fetch(cfgUrl + '?t=' + Date.now(), { cache: 'no-store' });
    if (r.ok) {
      const body = await r.json();
      if (body && body.name === name) { live = true; break; }
    }
  } catch { /* not up yet */ }
  await new Promise((r) => setTimeout(r, 5000));
}

const total = ((Date.now() - t0) / 1000).toFixed(1);
const pushTime = ((pushed - t0) / 1000).toFixed(1);

if (!live) {
  console.error(`\n  ! pushed in ${pushTime}s but ${url} is not serving the new config yet after ${total}s. Check Pages.\n`);
  process.exit(1);
}

console.log(`\n  ✓ ${vertical} shell "${name}" — ${url}`);
console.log(`    initials ${initials} · accent ${accent}${needsPhone ? ` · phone ${phone} · whatsapp ${whatsapp}` : ''}`);
console.log(`    pushed in ${pushTime}s, live after ${total}s\n`);
