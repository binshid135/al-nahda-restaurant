import { signIn, auth } from "../../../auth";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { local } from "../../../lib/store";
import PasswordField from "./PasswordField";
export default async function Login({ searchParams }) {
  if (await auth()) redirect("/admin");
  const { failed } = await searchParams;
  async function login(form) {
    "use server";
    try {
      await signIn("credentials", {
        email: form.get("email"),
        password: form.get("password"),
        redirect: false,
      });
    } catch (e) {
      if (!(e instanceof AuthError)) throw e;
      redirect(e.type === "CredentialsSignin"
        ? "/admin/login?failed=credentials"
        : "/admin/login?failed=service");
    }
    redirect("/admin");
  }
  return (
    <main className="login">
      <form action={login}>
        <small>AL NAHDA · SHARJAH</small>
        <h1>Menu studio</h1>
        <label>
          Email
          <input type="email" name="email" required autoComplete="username" />
        </label>
        <PasswordField />
        {failed && (
          <p className="error" role="alert">
            {failed === "service"
              ? "Sign-in is unavailable. Check the server logs for details."
              : local
                ? "Email or password didn't match. Use ADMIN_EMAIL and ADMIN_PASSWORD from .env.local, without the surrounding quotes. The values in .env.example are samples."
                : "Email or password didn't match, or the account is temporarily locked."}
          </p>
        )}
        <button className="primary">Sign in</button>{" "}
        <a href="/">Back to restaurant</a>
      </form>
    </main>
  );
}
