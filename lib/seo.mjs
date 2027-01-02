// Shared, stable identifiers and structured data for the public restaurant site.
export const homeSeo = {
  title: "Al Nahda Restaurant Sharjah | Kerala Food, Biryani & Porotta",
  description:
    "Kerala and South Indian food in Al Nahda, Sharjah. Explore Malabar biryani, porotta, beef fry, breakfast, Kerala meals and seafood. Dine in or order delivery.",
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
    description: homeSeo.description,
    logo: new URL("/assets/restaurant-logo.png", domain).href,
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
  if (/^Open daily\s*[·•]\s*5 AM\s*[-–—]\s*12 midnight$/i.test(String(settings.hours || "").trim())) {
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
    alternateName: "Al Nahda Restaurant Sharjah",
    inLanguage: ["en", "ar", "ml"],
    publisher: { "@id": restaurant["@id"] },
  };
}

export function breadcrumbMarkup(domain, category) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": new URL(menuCategoryPath(category.slug) + "#breadcrumb", domain).href,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: new URL("/", domain).href },
      { "@type": "ListItem", position: 2, name: category.short || category.name, item: new URL(menuCategoryPath(category.slug), domain).href },
    ],
  };
}

// SEO titles describe real menu collections instead of keyword-only landing pages.
export function categorySeo(category) {
  const title = category.name + " in Al Nahda, Sharjah";
  const description = String(category.desc || "").trim();
  const localDescription = /al nahda|sharjah/i.test(description)
    ? description
    : description + (description && !/[.!?]$/.test(description) ? "." : "") +
      " View the menu at Al Nahda Restaurant in Sharjah.";
  return { title, description: localDescription.trim() };
}

export function categoryPageMarkup(domain, category, restaurant) {
  const home = new URL("/", domain).href;
  const url = new URL(menuCategoryPath(category.slug), home).href;
  const seo = categorySeo(category);
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": url + "#webpage",
    url,
    name: seo.title,
    description: seo.description,
    isPartOf: { "@id": home + "#website" },
    about: { "@id": restaurant["@id"] },
    mainEntity: { "@id": category.schema["@id"] },
    breadcrumb: { "@id": url + "#breadcrumb" },
    inLanguage: "en",
  };
}

export function publicSitemap(data) {
  const domain = data.schema.url;
  const urls = (images) => [...new Set(
    images.filter(Boolean).map((image) => new URL(image, domain).href)
      .filter((image) => /^https?:\/\//i.test(image))
  )];
  return [
    {
      url: new URL("/", domain).href,
      images: urls([data.banner, ...data.categories.map((c) => c.cover)]),
    },
    ...data.categories.map((c) => ({
      url: new URL(menuCategoryPath(c.slug), domain).href,
      images: urls([c.cover, ...c.items.map((item) => item.img)]),
    })),
  ];
}
