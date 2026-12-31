import { cache } from "react";
import { unstable_cache } from "next/cache";
import { read, local } from "./store";
import { picture } from "./image";
import original from "../data/menu.json";
const cached = unstable_cache(
  async () => (await read()).content,
  ["published-menu"],
  { revalidate: 60 },
);
export const published = cache(async () => {
  const { items, media, settings, groups, pages } = local
    ? (await read()).content
    : await cached();
  const byId = new Map(media.map((m) => [m.id, m]));
  const rank = (a, b) => (a.order || 0) - (b.order || 0);
  const visible = groups.filter((g) => g.active).sort(rank);
  const dishes = items
    .filter((i) => i.active && visible.some((g) => g.id === i.key))
    .sort(rank)
    .map((i) => {
      const m = byId.get(i.image);
      return {
        ...i,
        img: picture(m),
        large: picture(m, 1400),
        photo: {
          width: m.width || 600,
          height: m.height || 400,
          source: m.source,
          related: m.related,
          label: m.label || m.name,
        },
        display: i.asp
          ? "ASP – ask for price"
          : i.price
            ? "AED " + i.price
            : "Ask for price",
      };
    });
  const domain = process.env.SITE_URL || original.domain;
  const categories = pages
    .map((p) => {
      const keys = visible.filter((g) => g.page === p.slug).map((g) => g.id);
      const list = dishes.filter((i) => keys.includes(i.key));
      return {
        ...p,
        keys,
        cover: picture(byId.get(p.image), 960),
        items: list,
        count: list.length,
        schema: {
          "@context": "https://schema.org",
          "@type": "MenuSection",
          name: p.name,
          hasMenuItem: list.map((i) => ({
            "@type": "MenuItem",
            name: i.name,
            description: i.desc,
            image: new URL(i.img, domain).href,
            ...(i.price && !i.price.includes("/")
              ? {
                  offers: {
                    "@type": "Offer",
                    priceCurrency: "AED",
                    price: i.price,
                    availability:
                      "https://schema.org/" +
                      (i.available ? "InStock" : "OutOfStock"),
                  },
                }
              : {}),
          })),
        },
      };
    })
    .filter((c) => c.count);
  const schema = {
    ...original.schema,
    url: domain,
    "@id": domain + "/#restaurant",
    telephone: "+" + settings.phone,
    address: settings.address,
    image: new URL(picture(byId.get(settings.banner), 1920), domain).href,
    hasMenu: {
      "@type": "Menu",
      hasMenuSection: categories.map((c) => c.schema),
    },
  };
  delete schema.menu;
  if (settings.hours !== "Open daily · 5 AM – 12 midnight")
    delete schema.openingHours;
  return {
    categories,
    schema,
    names: Object.fromEntries(visible.map((g) => [g.id, g.name])),
    settings,
    banner: picture(byId.get(settings.banner), 1920),
    client: {
      settings,
      items: dishes,
      groups: visible.map((g) => ({
        ...g,
        img: picture(byId.get(g.image), 160),
      })),
    },
  };
});
