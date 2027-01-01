// Shared, stable identifiers and structured data for the public restaurant site.
export const homeSeo = {
  title: "Al Nahda Restaurant Sharjah | Kerala Food & Malabar Biryani",
  description:
    "Explore Kerala and South Indian food in Al Nahda, Sharjah. View biryani, porotta, Kerala meals and dine-in prices. Order via WhatsApp, Talabat or Noon.",
};

export function menuCategoryPath(slug) {
  return "/menu/" + slug;
}

// The editable menu studio stores the full display address as a string. Keep
// the verified locality fields when it uses the known restaurant address.
export function postalAddress(base, displayAddress) {
  const shown = String(displayAddress || "").trim();
  const known = `${base.streetAddress}, ${base.addressLocality}, UAE`;
  if (!shown || shown.toLowerCase() === known.toLowerCase()) return { ...base };
  const localSuffix = /,\s*Al Nahda,\s*Sharjah,\s*(?:UAE|United Arab Emirates)$/i;
  if (localSuffix.test(shown)) {
    return { ...base, streetAddress: shown.replace(localSuffix, "") };
  }
  return { "@type": "PostalAddress", streetAddress: shown };
}

export function restaurantMarkup(original, settings, categories, banner) {
  const domain = original.domain;
  const home = new URL("/", domain).href;
  const base = original.schema;
  const schema = {
    ...base,
    "@id": home + "#restaurant",
    url: home,
    telephone: "+" + String(settings.phone).replace(/^\+/, ""),
    address: postalAddress(base.address, settings.address),
    image: new URL(banner, domain).href,
    menu: home + "#menu",
    hasMenu: {
      "@type": "Menu",
      "@id": home + "#menu",
      name: "Al Nahda Restaurant Menu",
      url: home + "#menu",
      hasMenuSection: categories.map((c) => c.schema),
    },
  };
  // Only declare the hours we can reliably interpret from the published settings.
  delete schema.openingHours;
  delete schema.openingHoursSpecification;
  if (settings.hours === "Open daily · 5 AM – 12 midnight") {
    schema.openingHoursSpecification = {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      opens: "05:00",
      closes: "00:00",
    };
  }
  return schema;
}

export function websiteMarkup(domain, restaurant) {
  const home = new URL("/", domain).href;
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": home + "#website",
    url: home,
    name: restaurant.name,
    publisher: { "@id": restaurant["@id"] },
  };
}

export function breadcrumbMarkup(domain, category) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: new URL("/", domain).href },
      { "@type": "ListItem", position: 2, name: category.short || category.name, item: new URL(menuCategoryPath(category.slug), domain).href },
    ],
  };
}
