"use client";
import Crop from "./Crop";
import { useState, useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Utensils,
  LayoutGrid,
  Images,
  Star,
  Settings,
  History,
  LogOut,
  Plus,
  Search,
  X,
  ArrowUpRight,
  Pencil,
  PanelsTopLeft,
  Upload,
  Trash2,
} from "lucide-react";
import { save, upload, ticket } from "./actions";
import { picture } from "../../lib/image";
const tabs = [
  ["items", "Menu items", Utensils],
  ["groups", "Categories", LayoutGrid],
  ["pages", "Menu pages", PanelsTopLeft],
  ["media", "Media library", Images],
  ["featured", "Featured", Star],
  ["settings", "Restaurant", Settings],
  ["history", "Activity", History],
] as const;
export default function Dashboard({
  initial,
  revision,
  history,
  local,
  localPhotos,
  logout,
}) {
  const [data, set] = useState(initial),
    [rev, setRev] = useState(revision),
    [events, setEvents] = useState(history);
  const [tab, choose] = useState("items"),
    [q, query] = useState(""),
    [filter, select] = useState(""),
    [status, show] = useState("");
  const [d, edit] = useState<Record<string, any> | null>(null),
    [picker, pick] = useState(false),
    [term, find] = useState("");
  const [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [notice, note] = useState("");
  const [file, preview] = useState<File | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const { items, groups, media, settings } = data;
  const type = tab === "featured" ? "items" : tab,
    title = tabs.find((t) => t[0] === tab)[1];
  const photo = (id) => media.find((m) => m.id === id),
    group = (id) => groups.find((g) => g.id === id);
  const active = items.filter((i) => i.active && group(i.key)?.active);
  function go(t) {
    choose(t);
    query("");
    select("");
    show("");
    fail("");
    note("");
  }
  function open(row) {
    edit({ ...row });
    pick(false);
    find("");
    fail("");
    note("");
  }
  function add() {
    const base = {
      id: crypto.randomUUID(),
      name: "",
      ar: "",
      ml: "",
      image: "",
      desc: "",
      active: true,
    };
    open(
      type === "items"
        ? {
            ...base,
            key: filter || groups[0].id,
            descAr: "",
            descMl: "",
            price: "",
            note: "",
            asp: false,
            available: true,
            featured: tab === "featured",
            popular: false,
          }
        : { ...base, page: data.pages[0].slug },
    );
  }
  async function persist(kind, row) {
    wait(true);
    fail("");
    note("");
    try {
      const r = await save(rev, kind, row);
      if (r.error) {
        fail(r.error);
        return false;
      }
      set(r.content);
      setRev(r.revision);
      note(r.summary);
      setEvents(
        [{ ...r, content: undefined, createdAt: new Date() }, ...events].slice(
          0,
          50,
        ),
      );
      if (kind !== "media") edit(null);
      return true;
    } catch {
      fail("Save failed. Refresh to check your session and the latest menu.");
      return false;
    } finally {
      wait(false);
    }
  }
  const imageKey = type === "settings" ? "banner" : "image";
  function assign(id) {
    if (d) {
      edit({ ...d, [imageKey]: id });
      pick(false);
    }
  }
  async function send(file: File) {
    if (!file) return;
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 10485760
    ) {
      fail("Choose a JPG, PNG or WebP up to 10 MB.");
      return;
    }
    wait(true);
    fail("");
    try {
      const form = new FormData();
      form.set("title", file.name.replace(/\.[^.]+$/, ""));
      if (localPhotos) form.set("file", file);
      else {
        const { cloud_name, ...params } = await ticket();
        const body = new FormData();
        Object.entries(params).forEach(([k, v]) => body.append(k, String(v)));
        body.append("file", file);
        const res = await fetch(
          "https://api.cloudinary.com/v1_1/" + cloud_name + "/image/upload",
          { method: "POST", body },
        );
        if (!res.ok) throw Error();
        form.set("publicId", (await res.json()).public_id);
      }
      const m = await upload(form);
      if (await persist("media", m)) {
        assign(m.id);
        query("");
      }
    } catch {
      fail("Upload failed. Check the file and storage settings.");
    } finally {
      wait(false);
    }
  }
  const uploadButton = (
    <button
      type="button"
      disabled={busy}
      onClick={() => input.current?.click()}
    >
      <Upload size={16} />
      Upload photo
    </button>
  );
  const match = (r, t) =>
    [r.name, r.id, r.ar, r.ml]
      .join(" ")
      .toLowerCase()
      .includes(t.trim().toLowerCase());
  function library(search) {
    return (
      <div className="photos">
        {media
          .filter((m) => match(m, search))
          .map((m) => (
            <article key={m.id}>
              <button
                type="button"
                onClick={() =>
                  d ? assign(m.id) : window.open(m.url, "_blank", "noopener")
                }
              >
                <img loading="lazy" src={picture(m, 300)} alt="" />
                <span>{m.name || m.id}</span>
              </button>
              {!d && (
                <button
                  aria-label={"Remove " + m.name}
                  disabled={busy}
                  onClick={() =>
                    confirm(
                      "Remove unused image from the library? The original file will be retained.",
                    ) && persist("remove", m.id)
                  }
                >
                  <Trash2 size={15} />
                </button>
              )}
            </article>
          ))}
      </div>
    );
  }
  const rows = (
    ["items", "groups", "pages"].includes(type) ? [...data[type]] : []
  )
    .sort((a, b) => (a.order || 0) - (b.order || 0))
    .filter(
      (r) =>
        match(r, q) &&
        (!filter || r.key === filter) &&
        (tab !== "featured" || r.featured) &&
        (!status ||
          (status === "archived"
            ? !r.active
            : status === "sold"
              ? r.active && group(r.key)?.active && !r.available
              : r.active && group(r.key)?.active && r.available)),
    );
  function field(key, label, required = false) {
    return (
      <label>
        {label}
        <input
          required={required}
          maxLength={600}
          value={d[key]}
          onChange={(e) => edit({ ...d, [key]: e.target.value })}
        />
      </label>
    );
  }
  function toggle(key, label) {
    return (
      <label className="check">
        <input
          type="checkbox"
          checked={d[key]}
          onChange={(e) => edit({ ...d, [key]: e.target.checked })}
        />
        {label}
      </label>
    );
  }
  function options(key, label, values) {
    return (
      <label>
        {label}
        <select
          value={d[key]}
          onChange={(e) => edit({ ...d, [key]: e.target.value })}
        >
          {values.map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
    );
  }
  const editorTitle =
    type === "items"
      ? "dish"
      : type === "pages"
        ? "menu page"
        : type === "groups"
          ? "category"
          : "restaurant";
  return (
    <div className="workspace">
      <input
        ref={input}
        hidden
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => {
          const f = e.target.files[0];
          if (
            f &&
            f.size <= 10485760 &&
            ["image/jpeg", "image/png", "image/webp"].includes(f.type)
          )
            preview(f);
          else fail("Choose a JPG, PNG or WebP up to 10 MB.");
          e.target.value = "";
        }}
      />
      {file && (
        <Crop
          file={file}
          banner={type === "settings"}
          cancel={() => preview(null)}
          accept={(f) => {
            preview(null);
            send(f);
          }}
        />
      )}
      <aside>
        <div className="brandmark">
          <b>AN</b>
          <div>
            Al Nahda<small>MENU STUDIO</small>
          </div>
        </div>
        <nav>
          {tabs.map(([key, label, Icon]) => (
            <button
              key={key}
              className={tab === key ? "current" : ""}
              onClick={() => go(key)}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>
        <form action={logout}>
          <button>
            <LogOut size={17} />
            Sign out
          </button>
        </form>
      </aside>
      <main>
        <header>
          <small>
            {local ? "LOCAL PREVIEW" : "RESTAURANT ADMIN"} · {localPhotos ? "LOCAL PHOTOS" : "CLOUDINARY"}
          </small>
          <a href="/" target="_blank">
            View website <ArrowUpRight size={16} />
          </a>
        </header>
        <div className="line">
          <h1>{title}</h1>
          {["items", "groups"].includes(type) ? (
            <button className="primary" onClick={add}>
              <Plus size={18} />
              Add {editorTitle}
            </button>
          ) : type === "media" ? (
            uploadButton
          ) : null}
        </div>
        {tab === "items" && (
          <div className="stats">
            {[
              ["All dishes", items.length, ""],
              ["Available", active.filter((i) => i.available).length, "on"],
              ["Sold out", active.filter((i) => !i.available).length, "sold"],
              ["Archived", items.filter((i) => !i.active).length, "archived"],
            ].map(([s, n, k]) => (
              <button
                key={s}
                className={status === k ? "selected" : ""}
                onClick={() => show(String(k))}
              >
                {s}
                <b>{n}</b>
              </button>
            ))}
          </div>
        )}
        {!d && (
          <div role="status" className={error ? "error" : "success"}>
            {busy ? "Saving…" : error || notice}
          </div>
        )}
        {type === "history" ? (
          <section>
            {!events.length && <p>No changes yet.</p>}
            {events.map((e) => (
              <div className="row" key={e.revision}>
                <div>
                  {e.summary}
                  <small>
                    {e.actor} ·{" "}
                    {new Date(e.createdAt).toLocaleString("en-GB", {
                      timeZone: "Asia/Dubai",
                    })}
                  </small>
                </div>
              </div>
            ))}
          </section>
        ) : type === "settings" ? (
          <section>
            <img
              className="banner"
              src={picture(photo(settings.banner), 1200)}
              alt="Restaurant banner"
            />
            <h2>Al Nahda Restaurant</h2>
            <p>{settings.address}</p>
            <p>
              {settings.hours} · +{settings.phone}
            </p>
            <button onClick={() => open(settings)}>
              Edit details & banner
            </button>
          </section>
        ) : (
          <section>
            <div className="tools">
              <Search size={18} />
              <input
                placeholder={"Search " + title.toLowerCase()}
                value={q}
                onChange={(e) => query(e.target.value)}
              />
              {type === "items" && (
                <select
                  aria-label="Category filter"
                  value={filter}
                  onChange={(e) => select(e.target.value)}
                >
                  <option value="">All categories</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            {type === "media" ? (
              library(q)
            ) : (
              <>
                <small>{rows.length} RESULTS</small>
                {rows.map((r) => (
                  <div className="row" key={r.id || r.slug}>
                    <img
                      src={picture(photo(r.image), 160)}
                      loading="lazy"
                      alt=""
                    />
                    <div className="grow">
                      <strong>{r.name}</strong>
                      <small>
                        {type === "items"
                          ? group(r.key)?.name
                          : type === "groups"
                            ? items.filter((i) => i.key === r.id).length +
                              " dishes"
                            : r.slug}
                        {r.featured ? " · Featured" : ""}
                        {r.active === false ? " · Archived" : ""}
                      </small>
                    </div>
                    {type === "items" && (
                      <>
                        <span className="price">
                          {r.price ? "AED " + r.price : r.asp ? "ASP" : "Ask"}
                        </span>
                        <button
                          className={"pill " + (r.available ? "yes" : "")}
                          disabled={busy}
                          onClick={() =>
                            persist("items", { ...r, available: !r.available })
                          }
                        >
                          {r.available ? "Available" : "Sold out"}
                        </button>
                      </>
                    )}
                    <button
                      disabled={busy}
                      aria-label={"Edit " + r.name}
                      onClick={() => open(r)}
                    >
                      <Pencil size={16} />
                    </button>
                  </div>
                ))}
                {!rows.length && <p>No matching entries.</p>}
              </>
            )}
          </section>
        )}
      </main>
      <Dialog.Root
        open={!!d}
        onOpenChange={(v) => {
          if (!v && !busy) edit(null);
        }}
      >
        {d && (
          <Dialog.Portal>
            <Dialog.Overlay className="shade" />
            <Dialog.Content
              aria-describedby={undefined}
              className="studio editor"
            >
              <div className="line">
                <Dialog.Title>
                  {picker
                    ? "Select photo"
                    : (d.name || type === "settings" ? "Edit " : "New ") +
                      editorTitle}
                </Dialog.Title>
                <Dialog.Close disabled={busy} aria-label="Close">
                  <X size={18} />
                </Dialog.Close>
              </div>
              {error && (
                <p role="alert" className="error">
                  {error}
                </p>
              )}
              {picker ? (
                <>
                  <div className="tools">
                    <button onClick={() => pick(false)}>Back</button>
                    <input
                      placeholder="Find a photo"
                      value={term}
                      onChange={(e) => find(e.target.value)}
                    />
                  </div>
                  {library(term)}
                </>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    persist(type, d);
                  }}
                >
                  <div className="tools">
                    {photo(d[imageKey]) && (
                      <img
                        className="thumb"
                        src={picture(photo(d[imageKey]), 240)}
                        alt="Selected"
                      />
                    )}
                    {uploadButton}
                    <button type="button" onClick={() => pick(true)}>
                      Choose existing
                    </button>
                  </div>
                  {busy && <p>Saving…</p>}
                  {type === "settings" ? (
                    <>
                      {field(
                        "phone",
                        "WhatsApp and phone · country code and digits only",
                        true,
                      )}
                      {field("address", "Address", true)}
                      {field("hours", "Opening hours", true)}
                    </>
                  ) : (
                    <>
                      {field("name", "English name", true)}
                      {type === "pages" ? (
                        field("short", "Short title", true)
                      ) : (
                        <div className="grid grid-cols-2 gap-3">
                          {field("ar", "Arabic")}
                          {field("ml", "Malayalam")}
                        </div>
                      )}
                      {type === "groups" &&
                        options(
                          "page",
                          "Menu page",
                          data.pages.map((p) => [p.slug, p.name]),
                        )}
                      {type === "items" && (
                        <>
                          {options(
                            "key",
                            "Category",
                            groups.map((g) => [g.id, g.name]),
                          )}
                          <div className="grid grid-cols-2 gap-3">
                            {!d.asp && field("price", "AED · e.g. 3 / 5")}
                            {options(
                              "note",
                              "Price note",
                              [
                                "",
                                "each",
                                "options",
                                "weekend",
                                "evening",
                                "weekendOptions",
                              ].map((v) => [v, v || "None"]),
                            )}
                          </div>
                          {toggle("asp", "Price on request (ASP)")}
                        </>
                      )}
                      {field("desc", "Description")}
                      {type === "items" && (
                        <>
                          <div className="grid grid-cols-2 gap-3">
                            {field("descAr", "Arabic description")}
                            {field("descMl", "Malayalam description")}
                          </div>
                          <div className="flex flex-wrap gap-3">
                            {toggle("available", "Available")}
                            {toggle("featured", "Featured")}
                            {toggle("popular", "Popular")}
                          </div>
                        </>
                      )}
                      {type !== "pages" && (
                        <label>
                          Display order ? lower appears first
                          <input
                            type="number"
                            min="-9999"
                            max="9999"
                            defaultValue={d.order ?? 0}
                            onChange={(e) =>
                              edit({ ...d, order: +e.target.value })
                            }
                          />
                        </label>
                      )}
                      {type !== "pages" &&
                        toggle("active", "Published (uncheck to archive)")}
                    </>
                  )}
                  <footer>
                    {type === "items" && items.some((i) => i.id === d.id) && (
                      <button
                        type="button"
                        onClick={() =>
                          open({
                            ...d,
                            id: crypto.randomUUID(),
                            name: d.name + " copy",
                            active: false,
                          })
                        }
                      >
                        Duplicate
                      </button>
                    )}
                    <Dialog.Close type="button" disabled={busy}>
                      Cancel
                    </Dialog.Close>
                    <button className="primary" disabled={busy}>
                      Save changes
                    </button>
                  </footer>
                </form>
              )}
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </Dialog.Root>
    </div>
  );
}
