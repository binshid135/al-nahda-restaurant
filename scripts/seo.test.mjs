import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { homeSeo, postalAddress, restaurantMarkup, websiteMarkup, breadcrumbMarkup, menuCategoryPath } from "../lib/seo.mjs";
const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"));
const original = read("../data/menu.json");
const catalog = read("../data/catalog.json");
const domain = "https://www.alnahdarestaurant.com";
const categories = catalog.pages.map((p) => ({ ...p, schema: { "@type": "MenuSection", name: p.name } }));
const restaurant = restaurantMarkup(original, catalog.settings, categories, "/assets/hero-source.webp");

test("Restaurant has the verified address, canonical URL, menu URL and hours", () => {
  assert.equal(restaurant["@type"], "Restaurant");
  assert.equal(restaurant.url, domain + "/");
  assert.equal(restaurant["@id"], domain + "/#restaurant");
  assert.equal(restaurant.telephone, "+971524818916");
  assert.equal(restaurant.address["@type"], "PostalAddress");
  assert.equal(restaurant.address.streetAddress, "Al Taawon Tower, 128 Al Nahda Street");
  assert.equal(restaurant.address.addressCountry, "AE");
  assert.equal(restaurant.menu, domain + "/#menu");
  assert.equal(restaurant.hasMenu.hasMenuSection.length, 8);
  assert.equal(restaurant.openingHoursSpecification.opens, "05:00");
  assert.equal(restaurant.openingHoursSpecification.closes, "00:00");
  assert.equal(restaurant.openingHoursSpecification.dayOfWeek.length, 7);
  assert.equal(restaurant.aggregateRating, undefined);
});
test("Changed hours and addresses do not publish unverified old details", () => {
  const changed = restaurantMarkup(original, { ...catalog.settings, hours: "Call for hours", address: "Updated premises" }, [], "/assets/hero-source.webp");
  assert.equal(changed.openingHours, undefined);
  assert.equal(changed.openingHoursSpecification, undefined);
  assert.deepEqual(changed.address, { "@type": "PostalAddress", streetAddress: "Updated premises" });
  assert.equal(postalAddress(original.schema.address, "New suite, Al Nahda, Sharjah, UAE").streetAddress, "New suite");
});
test("WebSite and all 8 menu breadcrumbs use matching canonical sitemap URLs", () => {
  const website = websiteMarkup(domain, restaurant);
  assert.equal(website.url, domain + "/");
  assert.equal(website.publisher["@id"], restaurant["@id"]);
  const xml = readFileSync(new URL("../public/sitemap.xml", import.meta.url), "utf8");
  for (const category of categories) {
    const markup = breadcrumbMarkup(domain, category);
    assert.equal(markup["@type"], "BreadcrumbList");
    assert.equal(markup.itemListElement[0].position, 1);
    assert.equal(markup.itemListElement[1].position, 2);
    const url = domain + menuCategoryPath(category.slug);
    assert.equal(markup.itemListElement[1].item, url);
    assert.ok(xml.includes(`<loc>${url}</loc>`));
  }
  assert.ok(homeSeo.title.includes("Sharjah"));
  assert.ok(homeSeo.description.includes("WhatsApp"));
});
