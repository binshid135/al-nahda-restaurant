import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const data = require("../data/menu.json");
global.window = {};
require("../public/menu-photos-20261230.js");
const js = fs.readFileSync("public/app-photos-20261230-v5.js", "utf8");
const descriptions = JSON.parse(js.match(/const FOOD_DESCRIPTIONS=(.*);/)[1]);
const featured = ["chicken-biryani", "pothi-beef", "fried-chicken"];
const groups = window.MENU_CATEGORIES.slice(1).map(([id, name, ar, ml]) => ({
  id,
  name,
  ar,
  ml,
  desc: window.MENU_GROUPS[id]?.description || "",
  image: window.MENU_GROUPS[id]?.image || "",
  page: data.categories.find((c) => c.keys.includes(id)).slug,
  active: true,
}));
const media = fs
  .readdirSync("public/assets/photos")
  .filter((x) => x.endsWith(".webp"))
  .map((file) => {
    const id = file.slice(0, -5);
    return {
      id,
      url: "/assets/photos/" + file,
      ...data.items.find((x) => x.id === id)?.photo,
    };
  });
media.push({
  id: "hero",
  url: "/assets/hero-source.webp",
  name: "Homepage banner",
});
for (const m of media)
  if (m.id !== "hero") {
    m.creditUrl = m.url;
    m.url = "/assets/photos/" + m.id + ".webp";
  }
const items = window.MENU.map(([id, key, name, ar, ml, popular]) => {
  const [price = "", note = ""] = window.PRINTED_PRICES[id] || [];
  const [desc = "", descAr = "", descMl = ""] = descriptions[id] || [];
  return {
    id,
    key,
    name,
    ar,
    ml,
    desc,
    descAr,
    descMl,
    price,
    note,
    asp: window.PRINTED_ASP.includes(id),
    image: id,
    featured: featured.includes(id),
    popular: !!popular,
    active: true,
    available: true,
  };
});
const settings = {
  phone: "971524818916",
  address: data.schema.address.streetAddress + ", Al Nahda, Sharjah, UAE",
  hours: "Open daily · 5 AM – 12 midnight",
  banner: "hero",
};
const pages = data.categories.map(({ name, slug, short, desc, image }) => ({
  name,
  slug,
  short,
  desc,
  image,
}));
if (
  items.some(
    (i) =>
      !media.some((m) => m.id === i.image) ||
      !groups.some((g) => g.id === i.key),
  )
)
  throw Error("Invalid seed");
fs.writeFileSync(
  "data/catalog.json",
  JSON.stringify({ items, groups, pages, settings, media }, null, 2),
);
console.log(items.length, groups.length, media.length, settings);
