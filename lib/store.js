import fs from "node:fs";
import { PrismaClient } from "@prisma/client";
import seed from "../data/catalog.json";
export const local =
  process.env.NODE_ENV === "development" &&
  process.env.LOCAL_MENU === "true" &&
  !process.env.VERCEL;
export const localPhotos = local && !(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);
export const db = (globalThis.nahdaDB ??= new PrismaClient());
const file = ".local/catalog.json";
export async function read() {
  if (local && fs.existsSync(file))
    return JSON.parse(fs.readFileSync(file, "utf8"));
  if (local || !process.env.DATABASE_URL)
    return { revision: 0, content: seed, history: [] };
  return db.catalog.findUniqueOrThrow({ where: { id: 1 } });
}
export async function history(row) {
  return local
    ? row.history
    : db.change.findMany({
        orderBy: { revision: "desc" },
        take: 50,
        select: { actor: true, summary: true, createdAt: true, revision: true },
      });
}
export async function commit(row, content, actor, summary) {
  const revision = row.revision + 1;
  const event = {
    revision,
    actor,
    summary,
    createdAt: new Date().toISOString(),
  };
  if (local) {
    fs.mkdirSync(".local", { recursive: true });
    if (
      fs.existsSync(file) &&
      JSON.parse(fs.readFileSync(file)).revision !== row.revision
    )
      throw Error("Conflict");
    fs.writeFileSync(
      file + ".tmp",
      JSON.stringify({
        revision,
        content,
        history: [event, ...row.history].slice(0, 50),
      }),
    );
    fs.renameSync(file + ".tmp", file);
  } else
    await db.$transaction([
      db.catalog.update({
        where: { id: 1, revision: row.revision },
        data: { revision, content },
      }),
      db.change.create({ data: { ...event, previous: row.content } }),
    ]);
}
