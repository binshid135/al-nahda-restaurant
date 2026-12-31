# Al Nahda Menu Studio

## Local preview

Use Node 24 and npm. Run npm ci, then node scripts/local.mjs once to create .env.local if it does not exist. Start with npm run dev -- -H 127.0.0.1. Open http://127.0.0.1:3000/admin and use ADMIN_EMAIL and ADMIN_PASSWORD in .env.local. Only use this mode on a trusted computer. Never publish the environment file. The local login uses a randomly generated password. Local mode requires LOCAL_MENU=true and is disabled in production and on Vercel.

The first edit creates .local/catalog.json. Local photos are converted to WebP in .local/photos. These edits are separate from the production database and will not be copied when deploying. Keep a backup of .local if you want to preserve local experiments. The production seed is data/catalog.json. It contains 227 dishes, 21 groups, eight menu pages, 228 food and category photos and the hero image. The old menu files and credit pages are retained as source material. Use the dashboard for ongoing updates.

## Editing the menu

For Cloudinary uploads with a local catalog, fill all three CLOUDINARY fields in .env.local. The header then shows CLOUDINARY. New uploads go to the real account, while previous local photos and local menu edits remain on this computer. Use a separate test account for upload tests.

- Search by dish name or filter by category. Click the status button to change availability immediately. Sold-out dishes remain visible but cannot be added to new baskets.
- Use the pencil to change text, select a category, set a price or toggle visibility. Separate multiple prices with a slash, for example 3 / 5. Blank prices show as an enquiry. ASP marks a price on request.
- Featured dishes appear at the top of the home menu. Popular also adds a dish to the Popular filter. Lower display order comes first. Uncheck Published to archive a dish or a whole group. Recheck it to restore.
- Categories are menu groups. Assign each to one of the eight existing public Menu pages. Empty pages are hidden. Restaurant controls the hero banner, phone, address and hours. Custom hours and address apply to all languages.
- Choose existing media or upload a JPG, PNG or WebP up to 10 MB and 40 megapixels. Crop or retain the original. Uploading adds the photo to the library immediately. Save changes to publish the assignment. Removing an unused entry keeps its source file for recovery. Deleting from Cloudinary directly can break old versions. Use only images you can publish.
- Activity displays the latest 50 changes. Concurrent edits are rejected when the revision has changed. Reload to see another user's changes. Customers with a menu already open should refresh it.

## Deploy on Vercel

1. Create a Neon Postgres database for this project and a Cloudinary product environment. Use a separate database for staging. Keep credentials outside Git.
2. On a trusted setup machine copy .env.example to .env.production.local and fill the variables. Use HTTPS origins without a trailing slash. Generate a fresh AUTH_SECRET using a random password generator with at least 32 random bytes. Use an owner password between 14 characters and 72 bytes. Keep the local preview credentials separate.
3. Install dependencies using npm ci. With a fresh database run the following commands from the project root.

```sh
node --env-file=.env.production.local node_modules/prisma/build/index.js db push
node --env-file=.env.production.local scripts/setup.mjs
```

The setup command creates the catalog only when missing. It creates or resets the specified owner and stores a bcrypt hash. Rerunning it resets that owner's password. A production sign-in locks for 15 minutes after five failed attempts. All provisioned accounts have the same editing permissions.

4. To copy the bundled images to Cloudinary run the following once before launch. This sends restaurant photos to the configured account and consumes Cloudinary storage. Keep the original files until you have verified delivery.

```sh
node --env-file=.env.production.local scripts/setup.mjs --images
```

Uploads use deterministic al-nahda/import identifiers without overwriting existing assets. Database URLs switch together after all uploads succeed. Interrupted uploads can be retried. New dashboard uploads use signed direct uploads under al-nahda/menu and unique identifiers. Delivery URLs use automatic format, quality and width transformations.

5. Import this Next.js project on Vercel. Set DATABASE_URL, AUTH_SECRET, AUTH_URL, SITE_URL and the three CLOUDINARY variables from the example. Set AUTH_TRUST_HOST=true only on your trusted Vercel deployment if host inference is unavailable. Do not add ADMIN_PASSWORD, ADMIN_EMAIL or LOCAL_MENU to Vercel. Use npm run build and the default Next.js output. Never deploy an out directory.
6. Verify login, publication, photo delivery, all eight category pages, the three languages and the WhatsApp recipient before switching your domain. Review public/sitemap.xml and public/robots.txt for the final public domain and image URLs. The bundled sitemap reflects the original static site.

## Data and recovery

Prisma stores the small menu as a revisioned JSONB document in Catalog. A transaction records the prior document and actor in Change and updates the current revision. Admin stores account hashes. The dashboard reads fresh data and public pages cache the published document for up to 60 seconds with invalidation on save. Without DATABASE_URL the customer site uses the packaged seed and production login is unavailable.

Configure database backups with the provider and independent Cloudinary backups. Change history keeps previous documents and grows with edits. Establish a retention policy and test restoration on a separate database before production recovery. No unattended backup or media-deletion job is enabled.

## Verification

Run npm run build. For the optional Edge browser smoke test use a disposable, empty local preview and run node --env-file=.env.local scripts/check.mjs while the dev server runs. It changes a price, restores it, uploads a test photo and creates an archived sample dish. Do not run against live data.
