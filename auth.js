import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { timingSafeEqual, createHash } from "node:crypto";
import { db, local } from "./lib/store";
const digest = (s) => createHash("sha256").update(s).digest();
export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { maxAge: 28800 },
  pages: { signIn: "/admin/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize({ email, password }) {
        if (
          typeof email !== "string" ||
          typeof password !== "string" ||
          !password ||
          password.length > 128
        )
          return null;
        email = email.trim().toLowerCase();
        if (local)
          return email === process.env.ADMIN_EMAIL &&
            process.env.ADMIN_PASSWORD &&
            timingSafeEqual(
              digest(password),
              digest(process.env.ADMIN_PASSWORD),
            )
            ? { id: email, email }
            : null;
        if (!process.env.DATABASE_URL) return null;
        const user = await db.admin.findUnique({ where: { email } });
        if (!user || user.lockedUntil > new Date()) return null;
        const ok = await bcrypt.compare(password, user.hash);
        const lock = !ok && user.failures >= 4;
        await db.admin.update({
          where: { email },
          data: {
            failures: ok || lock ? 0 : { increment: 1 },
            lockedUntil: lock ? new Date(Date.now() + 900000) : null,
          },
        });
        return ok ? { id: email, email } : null;
      },
    }),
  ],
});
