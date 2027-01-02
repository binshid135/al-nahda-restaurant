import { published } from "../lib/public";
import { publicSitemap } from "../lib/seo.mjs";

// The public menu is editable; include only currently published categories.
export const dynamic = "force-dynamic";
export default async function sitemap() {
  return publicSitemap(await published());
}
