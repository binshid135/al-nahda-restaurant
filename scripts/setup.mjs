import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import fs from "node:fs";
import { v2 as cloud } from "cloudinary";
const {
  DATABASE_URL,
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  CLOUDINARY_CLOUD_NAME: cloud_name,
  CLOUDINARY_API_SECRET: api_secret,
  CLOUDINARY_API_KEY: api_key,
} = process.env;
if (
  !DATABASE_URL ||
  !ADMIN_EMAIL ||
  !ADMIN_PASSWORD ||
  ADMIN_PASSWORD.length < 14
)
  throw Error("Set database and admin credentials first");
if (Buffer.byteLength(ADMIN_PASSWORD) > 72)
  throw Error("Use a password up to 72 bytes");
const db = new PrismaClient();
const email = ADMIN_EMAIL.toLowerCase();
const hash = await bcrypt.hash(ADMIN_PASSWORD, 12);
await db.admin.upsert({
  where: { email },
  create: { email, hash },
  update: { hash, failures: 0, lockedUntil: null },
});
const content = JSON.parse(fs.readFileSync("data/catalog.json"));
await db.catalog.upsert({
  where: { id: 1 },
  create: { id: 1, content },
  update: {},
});
if (process.argv.includes("--images")) {
  if (!cloud_name || !api_key || !api_secret)
    throw Error("Cloudinary settings required");
  cloud.config({ cloud_name, api_key, api_secret, secure: true });
  const row = await db.catalog.findUniqueOrThrow({ where: { id: 1 } });
  const next = structuredClone(row.content);
  for (const m of next.media) {
    if (!m.url.startsWith("/assets/")) continue;
    const r = await cloud.uploader.upload("public" + m.url, {
      public_id: "al-nahda/import/" + m.id,
      overwrite: false,
    });
    Object.assign(m, {
      url: r.secure_url,
      publicId: r.public_id,
      width: r.width,
      height: r.height,
      bytes: r.bytes,
    });
    console.log(m.id);
  }
  await db.$transaction([
    db.change.create({
      data: {
        actor: email,
        revision: row.revision + 1,
        previous: row.content,
        summary: "Imported Cloudinary images",
      },
    }),
    db.catalog.update({
      where: { id: 1, revision: row.revision },
      data: { content: next, revision: { increment: 1 } },
    }),
  ]);
}
await db.$disconnect();
