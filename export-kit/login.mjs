#!/usr/bin/env node
// Open this project's browser profile so you can log in once by hand. Later runs reuse the login.
//
//   node login.mjs                         open the recipe's login page (or its site)
//   node login.mjs --input base=http://…   fill inputs used in the login URL
//   node login.mjs --profile site/account  use another profile (several accounts)
import { MAIN_RECIPE, parseArgs, inputsFrom, print } from './lib/project.js';

const o = parseArgs(process.argv.slice(2), ['input']);
const { connect, closeSession, siteKey } = await import('./lib/browser.js');
const { render } = await import('./lib/render.js');
const { evalCond } = await import('./lib/conditions.js');
const { countTarget, textOfTarget } = await import('./lib/locator.js');
const { coerceInputs, defaultProfile } = await import('./lib/engine.js');
const { loadTemplate } = await import('./lib/library.js');
const { RecipeError, sleep, log } = await import('./lib/util.js');

try {
  const tpl = loadTemplate(MAIN_RECIPE).template;
  const site = tpl.site?.[0];
  const profile = typeof o.profile === 'string' ? o.profile : defaultProfile(tpl);
  // inputs only fill the login URL here, so a missing required input is fine unless the URL needs it
  const raw = await inputsFrom(o, RecipeError);
  const lenient = { inputs: Object.fromEntries(Object.entries(tpl.inputs || {}).map(([k, d]) => [k, { ...d, required: d.default !== undefined || k in raw ? d.required : false }])) };
  const scope = { inputs: coerceInputs(lenient, raw), vars: {}, account: {} };
  const rawUrl = tpl.account?.loginUrl || tpl.account?.checkUrl || tpl.startOn?.goto || `https://${siteKey(site) || site}/`;
  const url = String(render(rawUrl, scope) ?? '');
  if (!/^https?:\/\/[^/]/.test(url)) throw new RecipeError('INPUT_INVALID', `login URL "${rawUrl}" became "${url}"; pass the missing input with --input key=value`);

  const c = await connect(profile);
  await c.page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 }).catch((e) => log.info(`⚠️ ${String(e.message).split('\n')[0]}`));
  await c.page.bringToFront().catch(() => {});
  const check = tpl.account?.loginCheck;
  log.info(`\n🔐 Log in to ${site} in the Chrome window (profile ${profile}).`);
  log.info(check ? '   It is detected automatically when you are logged in.' : '   Press Enter here when you are done.');
  const probe = { url: () => c.page.url(), count: (t) => countTarget(c.page, t), text: (t) => textOfTarget(c.page, t) };
  let enter = false;
  if (process.stdin.isTTY) process.stdin.once('data', () => (enter = true));
  const deadline = Date.now() + 20 * 60 * 1000;
  let loggedIn = false;
  while (Date.now() < deadline && !enter) {
    if (check && (await evalCond(check, scope, probe).catch(() => ({ pass: false }))).pass) { loggedIn = true; break; }
    await sleep(1500);
  }
  process.stdin.pause();
  await sleep(1500);
  await closeSession(profile, c.browser);
  print({ status: loggedIn || enter ? 'ok' : 'timeout', profile, loggedIn: check ? loggedIn : null });
} catch (e) {
  print({ status: 'failed', error: { code: e.code || 'ERROR', message: String(e.message || e) } });
  process.exitCode = 1;
}
