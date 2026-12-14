import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync("public/index.html", "utf8");
const pagesWorkflow = readFileSync(".github/workflows/github-pages.yml", "utf8");
const blocks = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
  .map(match => match[1])
  .filter(code => code.trim().length > 0);

if (blocks.length === 0) {
  throw new Error("No inline JavaScript block was found in public/index.html");
}

for (const [index, code] of blocks.entries()) {
  new vm.Script(code, { filename: `public/index.html:inline-script-${index + 1}` });
}

if (!/<meta[^>]*name="robots"[^>]*content="noindex,nofollow,noarchive"/i.test(html)) {
  throw new Error("Private app must be excluded from search indexing through its HTML metadata");
}

if (!/<html[^>]*lang="fa"[^>]*dir="rtl"/i.test(html)) {
  throw new Error("The document must declare Persian RTL language metadata");
}

if (!html.includes('<label for="') || !html.includes("function fld(") || !html.includes("function area(")) {
  throw new Error("Shared form helpers must associate labels with controls");
}

if (!html.includes('id="entrySelect"') || !html.includes('id="entryVerifyForm"') ||
    !html.includes("کلمهٔ اختصاصی") || !html.includes('id="chooseAmir"') || !html.includes('id="chooseDiana"')) {
  throw new Error("Phrase-only identity selection and entry form must be present");
}
if (/id="entry(?:Login|Setup|Username|Password|Email)/.test(html) ||
    html.includes("اسم دلخواهت را بنویس") || html.includes("رمزم رو فراموش کردم")) {
  throw new Error("Legacy username/password setup and login UI must be removed");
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

if (/SUPABASE_SERVICE_ROLE_KEY|sb_secret_[A-Za-z0-9_-]+/i.test(html)) {
  throw new Error("A server-side Supabase secret appears in the public HTML");
}

if (!pagesWorkflow.includes("actions/upload-pages-artifact") ||
    !pagesWorkflow.includes("actions/deploy-pages") ||
    !pagesWorkflow.includes("path: public")) {
  throw new Error("GitHub Pages deployment workflow must publish the public directory");
}

console.log(`Validated ${blocks.length} inline JavaScript block(s), Persian RTL metadata, noindex privacy, form labels, safe external links, public-secret scan, and GitHub Pages deployment configuration.`);
