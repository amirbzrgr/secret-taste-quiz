import { chromium } from "playwright";

const edgeHealth = await fetch("https://jvanpntqxwhhqbxqlxjf.supabase.co/functions/v1/dimi-land-web/health");
const healthBody = await edgeHealth.json();
if (!edgeHealth.ok || healthBody.ok !== true) {
  throw new Error("Live Edge Function health check failed");
}
console.log("Live Edge Function health check passed.");

for (const persona of ["amir", "diana"]) {
  const entryStatus = await fetch("https://jvanpntqxwhhqbxqlxjf.supabase.co/functions/v1/dimi-land-web/entry/status", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ persona })
  });
  const entryStatusBody = await entryStatus.json();
  if (!entryStatus.ok || typeof entryStatusBody.setup_required !== "boolean") {
    throw new Error(`Live entry status check failed for ${persona}: HTTP ${entryStatus.status} ${JSON.stringify(entryStatusBody)}`);
  }
}
console.log("Live two-person entry status checks passed.");

const passwordGuard = await fetch("https://jvanpntqxwhhqbxqlxjf.supabase.co/functions/v1/dimi-land-web/password/check", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ password: "short" })
});
const passwordGuardBody = await passwordGuard.json();
if (passwordGuard.status !== 400 || !String(passwordGuardBody.error || "").includes("۱۲")) {
  throw new Error(`Password guard validation failed: HTTP ${passwordGuard.status} ${JSON.stringify(passwordGuardBody)}`);
}
console.log("Live password guard minimum-length check passed.");


try {
  const netlifyResponse = await fetch("https://secret-taste-quiz-b1ph.netlify.app/", {
    signal: AbortSignal.timeout(15000)
  });
  const netlifyHtml = await netlifyResponse.text();
  console.log("Netlify live probe:", {
    status: netlifyResponse.status,
    robots: netlifyResponse.headers.get("x-robots-tag"),
    hasCsp: Boolean(netlifyResponse.headers.get("content-security-policy")),
    hasNoindexMeta: /<meta[^>]*name="robots"[^>]*content="noindex,nofollow,noarchive"/i.test(netlifyHtml),
    hasPersianTitle: netlifyHtml.includes("DiMi Land — دنیای کوچولوی ما"),
    htmlBytes: Buffer.byteLength(netlifyHtml)
  });
} catch (error) {
  console.warn("Netlify live probe could not be completed:", error.message);
}

const browser = await chromium.launch({ headless: true });
const widths = [320, 375, 414, 768, 1280];
const failures = [];

try {
  for (const width of widths) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.on("pageerror", error => failures.push(`width ${width}: ${error.message}`));

    await page.route("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.1", route =>
      route.fulfill({
        status: 200,
        contentType: "application/javascript",
        body: `window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})}})};`
      })
    );

    await page.route("**/functions/v1/dimi-land-web/entry/status", route => {
      const corsHeaders = {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "POST,OPTIONS",
        "access-control-allow-headers": "content-type",
        "content-type": "application/json"
      };
      if (route.request().method() === "OPTIONS") {
        return route.fulfill({ status: 204, headers: corsHeaders });
      }
      return route.fulfill({
        status: 200,
        headers: corsHeaders,
        body: JSON.stringify({ setup_required: true })
      });
    });

    await page.goto("http://127.0.0.1:3000", { waitUntil: "domcontentloaded" });
    await page.locator("#auth").waitFor({ state: "visible" });
    await page.locator("#chooseAmir").waitFor({ state: "visible" });
    await page.locator("#chooseDiana").waitFor({ state: "visible" });

    const metrics = await page.evaluate(() => {
      const box = document.querySelector(".authbox").getBoundingClientRect();
      return {
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        boxWidth: box.width,
        boxLeft: box.left,
        boxRight: box.right
      };
    });

    if (metrics.document > width + 1 || metrics.boxLeft < -1 || metrics.boxRight > width + 1) {
      failures.push(`width ${width}: horizontal overflow ${JSON.stringify(metrics)}`);
    }

    await page.locator("#chooseAmir").click();
    await page.locator("#entryQuestion").waitFor({ state: "visible" });
    await page.waitForFunction(() => document.querySelector("#entryQuestion")?.textContent.includes("کلمه") && document.querySelector("#entryQuestion")?.textContent.includes("امیر"));
    const amirQuestion = await page.locator("#entryQuestion").textContent();
    if (!amirQuestion?.includes("کلمه") || !amirQuestion?.includes("امیر")) failures.push(`width ${width}: Amir gate question missing`);
    await page.locator("#entryBack").click();
    await page.locator("#chooseDiana").click();
    await page.locator("#entryQuestion").waitFor({ state: "visible" });
    await page.waitForFunction(() => document.querySelector("#entryQuestion")?.textContent.includes("کلمه") && document.querySelector("#entryQuestion")?.textContent.includes("دیانا"));
    const dianaQuestion = await page.locator("#entryQuestion").textContent();
    if (!dianaQuestion?.includes("کلمه") || !dianaQuestion?.includes("دیانا")) failures.push(`width ${width}: Diana gate question missing`);

    await page.close();
  }

} finally {
  await browser.close();
}

if (failures.length) {
  throw new Error(failures.join("\n"));
}

console.log(`Login screen smoke test passed at widths: ${widths.join(", ")}px.`);
