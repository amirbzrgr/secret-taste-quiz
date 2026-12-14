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
    const amirQuestion = await page.locator("#entryQuestion").textContent();
    if (!amirQuestion?.includes("جمله")) failures.push(`width ${width}: Amir gate question missing`);
    await page.locator("#entryBack").click();
    await page.locator("#chooseDiana").click();
    await page.locator("#entryQuestion").waitFor({ state: "visible" });
    const dianaQuestion = await page.locator("#entryQuestion").textContent();
    if (!dianaQuestion?.includes("امیر")) failures.push(`width ${width}: Diana gate question missing`);

    await page.close();
  }

  // Probe the live Cloudflare upload without entering any credentials.
  const livePage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const liveErrors = [];
  livePage.on("pageerror", error => liveErrors.push("pageerror: " + error.message));
  livePage.on("requestfailed", request => liveErrors.push("requestfailed: " + request.url() + " :: " + (request.failure()?.errorText || "unknown")));
  livePage.on("console", message => {
    if (message.type() === "error") liveErrors.push("console: " + message.text());
  });
  const liveResponse = await livePage.goto("https://dimiland.amir-bzrgr.workers.dev/", { waitUntil: "domcontentloaded", timeout: 45000 });
  console.log("Cloudflare live HTTP status:", liveResponse?.status());
  await livePage.locator("#chooseAmir").waitFor({ state: "visible", timeout: 20000 });
  const liveLogo = await livePage.locator("#auth img.auth-logo").evaluate(img => ({ complete: img.complete, naturalWidth: img.naturalWidth, srcPrefix: img.getAttribute("src")?.slice(0, 30) }));
  console.log("Cloudflare live auth logo:", liveLogo);
  await livePage.locator("#chooseAmir").click();
  await livePage.waitForFunction(() => {
    const visible = id => {
      const el = document.getElementById(id);
      return el && !el.classList.contains("hidden");
    };
    return visible("entryVerify") || visible("entryLogin");
  }, { timeout: 20000 }).catch(() => {});
  console.log("Cloudflare live entry state after Amir click:", await livePage.evaluate(() => ({
    verifyVisible: !document.getElementById("entryVerify")?.classList.contains("hidden"),
    loginVisible: !document.getElementById("entryLogin")?.classList.contains("hidden"),
    error: document.getElementById("authError")?.textContent || ""
  })));
  console.log("Cloudflare live browser diagnostics:", liveErrors);
  if (liveErrors.length) failures.push("Cloudflare live browser errors: " + liveErrors.join(" | "));
  const liveEntryState = await livePage.evaluate(() => ({
    verifyVisible: !document.getElementById("entryVerify")?.classList.contains("hidden"),
    loginVisible: !document.getElementById("entryLogin")?.classList.contains("hidden")
  }));
  if (!liveEntryState.verifyVisible && !liveEntryState.loginVisible) failures.push("Cloudflare live Amir button did not reveal a login or verification panel.");
  if (!liveLogo.naturalWidth) failures.push("Cloudflare live auth logo did not load.");
  await livePage.close();
} finally {
  await browser.close();
}

if (failures.length) {
  throw new Error(failures.join("\n"));
}

console.log(`Login screen smoke test passed at widths: ${widths.join(", ")}px.`);
