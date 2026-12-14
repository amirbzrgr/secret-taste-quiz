import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync("public/index.html", "utf8");
const blocks = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
  .map(match => match[1])
  .filter(code => code.trim().length > 0);

if (blocks.length === 0) {
  throw new Error("No inline JavaScript block was found in public/index.html");
}

for (const [index, code] of blocks.entries()) {
  new vm.Script(code, { filename: `public/index.html:inline-script-${index + 1}` });
}

if (!/<html[^>]*lang="fa"[^>]*dir="rtl"/i.test(html)) {
  throw new Error("The document must declare Persian RTL language metadata");
}

if (/SUPABASE_SERVICE_ROLE_KEY|sb_secret_[A-Za-z0-9_-]+/i.test(html)) {
  throw new Error("A server-side Supabase secret appears in the public HTML");
}

console.log(`Validated ${blocks.length} inline JavaScript block(s), Persian RTL metadata, and public-secret scan.`);
