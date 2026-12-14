import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync("public/index.html", "utf8");
const netlify = readFileSync("netlify.toml", "utf8");
const publishHeaders = readFileSync("public/_headers", "utf8");
const vercel = JSON.parse(readFileSync("public/vercel.json", "utf8"));
const render = readFileSync("render.yaml", "utf8");
const blocks = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
  .map(match => match[1])
  .filter(code => code.trim().length > 0);

if (blocks.length === 0) {
  throw new Error("No inline JavaScript block was found in public/index.html");
}

for (const [index, code] of blocks.entries()) {
  new vm.Script(code, { filename: `public/index.html:inline-script-${index + 1}` });
}

if (!render.includes("runtime: static") || !render.includes("staticPublishPath: ./public") ||
    render.includes("BOT_TOKEN") || render.includes("ADMIN_CHAT_ID")) {
  throw new Error("Render must remain a static-only deployment without unrelated server secrets");
}

if (!/<meta[^>]*name="robots"[^>]*content="noindex,nofollow,noarchive"/i.test(html) ||
    (!netlify.includes("X-Robots-Tag") || !publishHeaders.includes("X-Robots-Tag"))) {
  throw new Error("Private app must be excluded from search indexing in HTML and Netlify headers");
}

if (!/<html[^>]*lang="fa"[^>]*dir="rtl"/i.test(html)) {
  throw new Error("The document must declare Persian RTL language metadata");
}

if (!html.includes('<label for="') || !html.includes("function fld(") || !html.includes("function area(")) {
  throw new Error("Shared form helpers must associate labels with controls");
}

const strictUsernameFields = (html.match(/minlength="8" maxlength="8" pattern="\\[0-9\\]\\{8\\}"/g) || []).length;
if (strictUsernameFields < 2 || !html.includes("۸ رقم انگلیسی")) {
  throw new Error("Initial account setup and login must require an 8-digit numeric username");
}

const strictPasswordFields = (html.match(/minlength="12"/g) || []).length;
if (strictPasswordFields < 4 || !html.includes("حداقل ۱۲ کاراکتر")) {
  throw new Error("All account and recovery password fields must enforce the 12-character minimum in the UI");
}

if (/<a\b(?=[^>]*target="_blank")(?![^>]*rel="noopener noreferrer")[^>]*>/i.test(html)) {
  throw new Error('External links opening a new tab must use rel="noopener noreferrer"');
}

if (!html.includes('aria-live="polite"') || !html.includes('aria-modal="true"') ||
    !html.includes('["health","🩺","تقویم سلامت خصوصی"]') ||
    !html.includes('health-calendar-v1') ||
    !html.includes('data-mode="puzzle"') ||
    !html.includes('data-mode="draw"') ||
    !html.includes('id="drawCanvas"') ||
    !html.includes('/password/check')) {
  throw new Error("Private health calendar, puzzle game, or password reputation check is missing");
}

const vercelHeaders = vercel.headers?.flatMap(rule => rule.headers || []) || [];
for (const header of ["X-Content-Type-Options", "X-Robots-Tag", "Referrer-Policy", "X-Frame-Options", "Permissions-Policy", "Strict-Transport-Security", "Content-Security-Policy"]) {
  if (!vercelHeaders.some(item => item.key === header) || !publishHeaders.includes(header)) {
    throw new Error(`Missing Vercel/Cloudflare security header: ${header}`);
  }
}

if (/SUPABASE_SERVICE_ROLE_KEY|sb_secret_[A-Za-z0-9_-]+/i.test(html)) {
  throw new Error("A server-side Supabase secret appears in the public HTML");
}

for (const header of [
  "X-Content-Type-Options",
  "Referrer-Policy",
  "X-Frame-Options",
  "Permissions-Policy",
  "Strict-Transport-Security",
  "Content-Security-Policy"
]) {
  if (!netlify.includes(header) || !publishHeaders.includes(header)) throw new Error(`Missing Netlify security header: ${header}`);
}

if (!netlify.includes("https://cdn.jsdelivr.net") ||
    !netlify.includes("https://jvanpntqxwhhqbxqlxjf.supabase.co") ||
    !netlify.includes("wss://jvanpntqxwhhqbxqlxjf.supabase.co") ||
    !publishHeaders.includes("https://cdn.jsdelivr.net") ||
    !publishHeaders.includes("https://jvanpntqxwhhqbxqlxjf.supabase.co") ||
    !publishHeaders.includes("wss://jvanpntqxwhhqbxqlxjf.supabase.co")) {
  throw new Error("Netlify CSP does not include the required app script/API/Realtime origins");
}

console.log(`Validated ${blocks.length} inline JavaScript block(s), Persian RTL metadata, noindex privacy, form labels, safe external links, public-secret scan, and Netlify/Vercel/Cloudflare/Render static security configuration.`);
