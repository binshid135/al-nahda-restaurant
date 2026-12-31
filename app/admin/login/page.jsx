import { signIn, auth } from "../../../auth";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
export default async function Login({ searchParams }) {
  if (await auth()) redirect("/admin");
  async function login(form) {
    "use server";
    try {
      await signIn("credentials", {
        email: form.get("email"),
        password: form.get("password"),
        redirectTo: "/admin",
      });
    } catch (e) {
      if (!(e instanceof AuthError)) throw e;
      redirect("/admin/login?failed=1");
    }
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
        <label>
          Password
          <input
            type="password"
            name="password"
            required
            autoComplete="current-password"
          />
        </label>
        {(await searchParams).failed && (
          <p role="alert">
            Sign-in failed. Check your details or try again later.
          </p>
        )}
        <button className="primary">Sign in</button>{" "}
        <a href="/">Back to restaurant</a>
      </form>
    </main>
  );
}
