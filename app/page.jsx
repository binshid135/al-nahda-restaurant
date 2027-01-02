import { load } from "cheerio";
import homeHTML from "../data/home-body.json";
import MenuInteractions from "./MenuInteractions";
import { published } from "../lib/public";
import { menuCategoryPath, websiteMarkup } from "../lib/seo.mjs";
export const dynamic = "force-dynamic";
export default async function Home() {
  const { schema, settings, client, categories, banner } = await published();
  const $ = load(
    homeHTML
      .replaceAll("971524818916", settings.phone)
      .replaceAll("052 481 8916", "+" + settings.phone),
    null,
    false,
  );
  $(".hero").css("--banner", 'url("' + banner + '")');
  $("[data-i=hours]").text(settings.hours);
  $("[data-i=address]").text(settings.address);
  $("#categories,#categorySelect,#featuredDishes,#menuItems").empty();
  $("#resultCount").text(client.items.length + " menu options");
  // Keep location and food categories visible in the server-rendered content.
  $("#browse-heading").text("Explore Kerala and South Indian food in Al Nahda");
  $(".browse-menu .section-head p").text(
    "Browse our Sharjah restaurant menu for Malabar biryani, Kerala breakfast, porotta and curries, rice meals, seafood, snacks and drinks. See dine-in prices and order options."
  );
  $(".browse-menu .menu-link").text("All " + client.items.length + " menu options");
  $("#signature").attr(
    "hidden",
    client.items.some((i) => i.featured) ? null : "hidden",
  );
  $(".browse-card").each((_, el) => {
    const card = $(el),
      c = categories.find((x) =>
        card.attr("href").includes("/" + x.slug + "/"),
      );
    if (!c) {
      card.remove();
      return;
    }
    card.attr("href", menuCategoryPath(c.slug));
    card.find("img").attr("src", c.cover);
    card.find("strong").text(c.short);
    card.find("small").text(c.count + " menu options");
  });
  for (const g of client.groups) {
    const list = client.items.filter((i) => i.key === g.id);
    if (!list.length) continue;
    const section = $(
      '<section class="menu-group"><div class="group-head"><h3></h3></div><div class="group-grid"></div></section>',
    );
    section.find("h3").text(g.name);
    for (const i of list) {
      const card = $(
        '<article class="dish with-photo"><div class="dish-top"><div><h3></h3><p></p></div><img class="dish-thumb" loading="lazy"></div><strong></strong></article>',
      );
      card.find("h3").text(i.name);
      card.find("p").text(i.desc);
      card.find("img").attr({ src: i.img, alt: i.photo.label || i.name });
      card.find("strong").text(i.display + (i.available ? "" : " · Sold out"));
      section.find(".group-grid").append(card);
    }
    $("#menuItems").append(section);
  }
  return (
    <>
      <link rel="stylesheet" href="/style-photos-20261230-v5.css" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([schema, websiteMarkup(schema.url, schema)]).replace(/</g, "\\u003c"),
        }}
      />
      <div
        style={{ display: "contents" }}
        dangerouslySetInnerHTML={{ __html: $.html() }}
      />
      <MenuInteractions menu={client} />
    </>
  );
}
