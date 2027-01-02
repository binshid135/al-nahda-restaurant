import { notFound } from "next/navigation";
import { published } from "../../../lib/public";
import { breadcrumbMarkup, categoryPageMarkup, categorySeo, menuCategoryPath } from "../../../lib/seo.mjs";
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }) {
  const data = await published();
  const { slug } = await params;
  const c = data.categories.find((c) => c.slug === slug);
  if (!c) return {};
  const { title, description } = categorySeo(c);
  const canonical = menuCategoryPath(c.slug);
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      siteName: "Al Nahda Restaurant",
      title,
      description,
      url: canonical,
      images: [{ url: c.cover, alt: c.short }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [c.cover],
    },
  };
}
function Item({ item }) {
  return (
    <article className="category-item">
      <figure>
        <img
          src={item.img}
          alt={item.photo?.label || item.name}
          width={item.photo?.width || 320}
          height={item.photo?.height || 240}
          loading="lazy"
          decoding="async"
        />
        {item.photo?.related && (
          <figcaption className="photo-related-caption">
            Related photo
          </figcaption>
        )}
      </figure>
      <div>
        <h3>{item.name}</h3>
        {item.desc && <p>{item.desc}</p>}
        <strong>
          {item.display}
          {!item.available && " · Sold out"}
        </strong>
      </div>
    </article>
  );
}
export default async function CategoryPage({ params }) {
  const data = await published();
  const { slug } = await params;
  const c = data.categories.find((c) => c.slug === slug);
  if (!c) notFound();
  return (
    <div className="category-page">
      <link rel="stylesheet" href="/style-photos-20261230-v5.css" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([c.schema, breadcrumbMarkup(data.schema.url, c), categoryPageMarkup(data.schema.url, c, data.schema)]).replace(/</g, "\\u003c"),
        }}
      />
      <header className="category-header">
        <div className="head shell">
          <a className="brand" href="/">
            <span className="monogram">AN</span>
            <span>
              <strong>Al Nahda</strong>
              <small>RESTAURANT · SHARJAH</small>
            </span>
          </a>
          <a className="button dine-button" href="/#menu">
            Full menu &amp; order
          </a>
        </div>
      </header>
      <main className="shell">
        <nav className="category-breadcrumb" aria-label="Breadcrumb">
          <a href="/">Home</a> / <a href="/#menu">Menu</a> / {c.short}
        </nav>
        <section className="category-hero">
          <div>
            <p className="eyebrow">AL NAHDA RESTAURANT · SHARJAH</p>
            <h1>{c.name} in Al Nahda, Sharjah</h1>
            <p>{c.desc}</p>
            <p>Visit Al Nahda Restaurant at {data.settings.address}, or view our complete menu for takeaway and delivery options.</p>
            <p>{c.count} menu options · Dine-in prices in AED</p>
            <a className="button primary" href="/#menu">
              Choose dishes &amp; order
            </a>
          </div>
          <img src={c.cover} alt={c.short} width="480" height="300" />
        </section>
        <nav aria-label="Other menu categories" className="category-links">
          {data.categories.map((x) => (
            <a
              key={x.slug}
              href={menuCategoryPath(x.slug)}
              aria-current={x.slug === slug ? "page" : undefined}
            >
              {x.short}
            </a>
          ))}
        </nav>
        <p className="category-credits">
          Photos are illustrative. Related photos show a similar dish or an
          option. <a href="/photo-credits.html">Photo credits</a>. Delivery
          prices may differ.
        </p>
        {c.keys.map((key) => (
          <section className="category-group" key={key}>
            <h2 className="category-title">{data.names[key]}</h2>
            <div className="category-grid">
              {c.items
                .filter((i) => i.key === key)
                .map((item) => (
                  <Item key={item.id} item={item} />
                ))}
            </div>
          </section>
        ))}
        <div className="category-menu-link">
          <strong>Ready to order?</strong>{" "}
          <a href="/#menu">Build your order from the complete menu</a> or{" "}
          <a href={"https://wa.me/" + data.settings.phone}>
            message us on WhatsApp
          </a>{" "}
          to confirm availability.
        </div>
      </main>
      <footer className="shell category-footer">
        <strong>Al Nahda Restaurant</strong>
        <p>
          {data.settings.address} ·{" "}
          <a href={"tel:+" + data.settings.phone}>+{data.settings.phone}</a>
        </p>
        <p>
          <a href="/">Home</a> · <a href="/#menu">Full menu</a> ·{" "}
          <a href="/photo-credits.html">Photo credits</a>
        </p>
      </footer>
    </div>
  );
}
