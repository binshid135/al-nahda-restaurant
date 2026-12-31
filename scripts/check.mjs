import fs from "node:fs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
if (process.env.LOCAL_MENU !== "true") throw Error("Requires local mode");
if (fs.existsSync(".local/catalog.json"))
  throw Error("Use an isolated empty local catalog for this test");
const b = await chromium.launch({ channel: "msedge" });
const p = await b.newPage({ baseURL: "http://127.0.0.1:3000" });
p.setDefaultTimeout(12000);
p.on("pageerror", (e) => console.log("ERROR", e.message));
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
try {
  await p.goto("/admin");
  await p.fill("[name=email]", process.env.ADMIN_EMAIL);
  await p.fill("[name=password]", process.env.ADMIN_PASSWORD);
  await click("Sign in");
  await p.waitForSelector(".stats");
  console.log("admin", await p.locator(".row").count());
  await p.fill(".tools input", "Appam");
  await click("Edit Appam");
  const price = p.getByLabel("AED ·");
  const before = await price.inputValue();
  await price.fill("12.34");
  await click("Save changes");
  await p.waitForSelector(".editor", { state: "hidden" });
  console.log("saved");
  const pub = await b.newPage({ baseURL: "http://127.0.0.1:3000" });
  pub.on("pageerror", (e) => console.log("public error", e.message));
  await pub.goto("/");
  await pub.waitForSelector('[data-add="appam"]', { timeout: 12000 });
  assert.match(
    await pub
      .locator(".dish")
      .filter({ has: pub.locator('[data-add="appam"]') })
      .first()
      .innerText(),
    /12.34/,
  );
  await pub.locator('[data-add="appam"]').first().click();
  console.log("basket", await pub.locator("#topCount").innerText());
  await pub.goto("/menu/kerala-breakfast");
  assert.match(await pub.locator("body").innerText(), /12.34/);
  await click("Edit Appam");
  await price.fill(before);
  await click("Save changes");
  await p.waitForSelector(".editor", { state: "hidden" });
  await p.setViewportSize({ width: 390, height: 844 });
  console.log(
    "mobile width",
    await p.evaluate(() => document.documentElement.scrollWidth),
  );
  await click("Add dish");
  await p.setInputFiles("input[type=file]", "public/assets/photos/appam.webp");
  await click("Use crop");
  await p.waitForSelector(".editor .thumb");
  console.log("local photo ok");
  await p.getByLabel("English name").fill("Local sample dish");
  await click("Save changes");
  await p.waitForSelector(".editor", { state: "hidden" });
  await pub.goto("/");
  await pub.getByText("Local sample dish", { exact: true }).first().waitFor();
  console.log("creation ok");
  await p.fill(".tools input", "Local sample dish");
  await click("Edit Local sample dish");
  await p.getByLabel("Published (uncheck to archive)").uncheck();
  await click("Save changes");
  await p.waitForSelector(".editor", { state: "hidden" });
  await pub.reload();
  assert.equal(
    await pub.getByText("Local sample dish", { exact: true }).count(),
    0,
  );
  console.log("archive ok");
  await click("Sign out");
  await p.waitForSelector(".login");
  console.log("logout ok");
} catch (e) {
  console.log(p.url(), (await p.locator("body").innerText()).slice(0, 350));
  throw e;
} finally {
  await b.close();
}
