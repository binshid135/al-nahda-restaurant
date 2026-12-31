"use server";
import { auth } from "../../auth";
import { commit, read, localPhotos } from "../../lib/store";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { v2 as cloud } from "cloudinary";
import fs from "node:fs/promises";
import sharp from "sharp";
import { z } from "zod";
const text = z.string().trim().max(600),
  name = text.min(1),
  id = z.string().regex(/^[a-z0-9-]{1,90}$/);
const common = {
  order: z.number().int().min(-9999).max(9999).default(0),
  id,
  name,
  ar: text,
  ml: text,
  image: id,
  active: z.boolean(),
  desc: text,
};
const models = {
  items: z.object({
    ...common,
    key: id,
    descAr: text,
    descMl: text,
    available: z.boolean(),
    popular: z.boolean(),
    featured: z.boolean(),
    asp: z.boolean(),
    price: z
      .string()
      .max(90)
      .regex(/^(?:\d{1,6}(?:\.\d{1,2})?(?:\s*\/\s*\d{1,6}(?:\.\d{1,2})?)*)?$/),
    note: z.enum([
      "",
      "each",
      "options",
      "evening",
      "weekend",
      "weekendOptions",
    ]),
  }),
  groups: z.object({ ...common, page: id }),
  settings: z.object({
    hours: name,
    address: name,
    phone: z.string().regex(/^[1-9]\d{7,14}$/),
    banner: id,
  }),
  pages: z.object({ slug: id, name, short: name, desc: text, image: id }),
};
async function owner() {
  const email = (await auth())?.user?.email;
  if (!email) throw Error("Sign in required");
  return email;
}
function configure() {
  const {
    CLOUDINARY_CLOUD_NAME: cloud_name,
    CLOUDINARY_API_KEY: api_key,
    CLOUDINARY_API_SECRET: api_secret,
  } = process.env;
  if (!cloud_name || !api_key || !api_secret)
    throw Error("Missing Cloudinary configuration");
  cloud.config({ cloud_name, api_key, api_secret, secure: true });
  return { cloud_name, api_key, api_secret };
}
export async function ticket() {
  await owner();
  const { cloud_name, api_key, api_secret } = configure();
  const params = {
    timestamp: Math.floor(Date.now() / 1000),
    public_id: "al-nahda/menu/" + randomUUID(),
    allowed_formats: "jpg,jpeg,png,webp",
    overwrite: "false",
  };
  return {
    cloud_name,
    api_key,
    ...params,
    signature: cloud.utils.api_sign_request(params, api_secret),
  };
}
export async function upload(form) {
  await owner();
  const title = name.parse(form.get("title"));
  if (localPhotos) {
    const file = form.get("file");
    if (!file || file.size > 10 * 1024 * 1024) throw Error("Invalid file");
    const img = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 40000000,
    });
    if (!["jpeg", "webp", "png"].includes((await img.metadata()).format))
      throw Error("Invalid image");
    const id = randomUUID();
    await fs.mkdir(".local/photos", { recursive: true });
    const { width, height, size } = await img
      .rotate()
      .resize({ width: 2000, withoutEnlargement: true })
      .webp({ quality: 86 })
      .toFile(".local/photos/" + id + ".webp");
    return {
      id,
      name: title,
      width,
      height,
      bytes: size,
      url: "/api/photos/" + id,
    };
  }
  configure();
  const publicId = z
    .string()
    .regex(/^al-nahda\/menu\/[a-f0-9-]{36}$/)
    .parse(form.get("publicId"));
  const r = await cloud.api.resource(publicId);
  if (
    r.bytes > 10485760 ||
    r.width * r.height > 40000000 ||
    !["jpg", "jpeg", "webp", "png"].includes(r.format)
  )
    throw Error("Invalid image");
  return {
    id: publicId.split("/").pop(),
    name: title,
    url: r.secure_url,
    width: r.width,
    height: r.height,
    bytes: r.bytes,
    publicId,
  };
}
export async function save(revision, type, input) {
  const email = await owner();
  const row = await read();
  if (revision !== row.revision)
    return { error: "The menu changed. Refresh before saving." };
  const c = structuredClone(row.content);
  let summary;
  if (type === "media") {
    const m = z
      .object({
        id: z.string().uuid(),
        name,
        width: z.number(),
        height: z.number(),
        bytes: z.number(),
        url: z.string(),
        publicId: z.string().optional(),
      })
      .parse(input);
    if (
      localPhotos
        ? m.url !== "/api/photos/" + m.id
        : !new RegExp(
            "^https://res.cloudinary.com/" +
              configure().cloud_name +
              "/image/upload/v[0-9]+/al-nahda/menu/" +
              m.id +
              "[.](jpg|jpeg|webp|png)$",
          ).test(m.url) || m.publicId !== "al-nahda/menu/" + m.id
    )
      throw Error("Invalid resource");
    if (c.media.some((x) => x.id === m.id)) throw Error("Duplicate");
    c.media.unshift(m);
    summary = "Uploaded " + m.name;
  } else if (type === "remove") {
    const key = id.parse(input);
    if (
      [...c.items, ...c.groups, ...c.pages].some((x) => x.image === key) ||
      c.settings.banner === key
    )
      return { error: "This image is still used. Replace it first." };
    c.media = c.media.filter((m) => m.id !== key);
    summary = "Removed unused media " + key;
  } else {
    if (!Object.hasOwn(models, type)) throw Error("Unknown action");
    const parsed = models[type].safeParse(input);
    if (!parsed.success)
      return {
        error:
          "Check " + parsed.error.issues[0].path.join(".") + " and try again.",
      };
    const value = parsed.data;
    if (!c.media.some((m) => m.id === (value.image || value.banner)))
      return { error: "Select a photo." };
    if (type === "settings") {
      c.settings = value;
      summary = "Updated restaurant settings";
    } else {
      const key = type === "pages" ? "slug" : "id";
      const index = c[type].findIndex((x) => x[key] === value[key]);
      if (index < 0 && !z.string().uuid().safeParse(value[key]).success)
        throw Error("Invalid ID");
      if (
        (type === "items" && !c.groups.some((g) => g.id === value.key)) ||
        (type === "groups" && !c.pages.some((p) => p.slug === value.page))
      )
        throw Error("Unknown category");
      if (type === "items" && value.asp) value.price = "";
      if (index < 0) c[type].push(value);
      else c[type][index] = value;
      summary =
        (index >= 0 &&
        type === "items" &&
        row.content.items[index].available !== value.available
          ? value.available
            ? "Restocked "
            : "Sold out "
          : index < 0
            ? "Created "
            : value.active === false
              ? "Archived "
              : "Updated ") + value.name;
    }
  }
  await commit(row, c, email, summary);
  revalidatePath("/", "layout");
  return { content: c, revision: revision + 1, summary, actor: email };
}
