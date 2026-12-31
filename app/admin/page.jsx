import { auth, signOut } from "../../auth";
import { redirect } from "next/navigation";
import { read, history, local, localPhotos } from "../../lib/store";
import Dashboard from "./Dashboard";
export default async function Admin() {
  const user = (await auth())?.user;
  if (!user) redirect("/admin/login");
  const row = await read();
  async function logout() {
    "use server";
    await signOut({ redirect: false });
    redirect("/admin/login");
  }
  return (
    <Dashboard
      initial={row.content}
      revision={row.revision}
      history={await history(row)}
      local={local}
      localPhotos={localPhotos}
      logout={logout}
    />
  );
}
