"use client";
import { useEffect, useState } from "react";
import { db, local, read, entry, Data } from "../data";
import { Portfolio, icons } from "../portfolio";

async function upload(file: File) {
  if (file.size > 5 * 1024 * 1024) throw Error("Limit each file to 5 MB.");
  if (!db)
    return new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onerror = () => reject(Error("File read failed"));
      r.onload = () => resolve(String(r.result));
      r.readAsDataURL(file);
    });
  const bucket = db.storage.from("portfolio");
  const { data, error } = await bucket.upload(
    crypto.randomUUID() + "." + file.type.split("/")[1],
    file,
  );
  if (error) throw error;
  return bucket.getPublicUrl(data.path).data.publicUrl;
}
const loginEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL?.trim();
export default function Admin() {
  const [signedIn, setSignedIn] = useState(false);
  const [data, set] = useState<Data>(),
    [message, msg] = useState("Loading…"),
    [preview, show] = useState(false),
    [busy, wait] = useState(false);
  useEffect(() => {
    (async () => {
      if (db) {
        const {
          data: { session },
        } = await db.auth.getSession();
        if (!session) return msg("Sign in with your owner account.");
        setSignedIn(true);
        const { data: owner, error } = await db.rpc("is_portfolio_owner");
        if (error || !owner)
          return msg(
            "Owner access required. Check your account and database setup.",
          );
      } else if (!local) return msg("Configure Supabase to enable publishing.");
      set(await read());
      msg("");
    })().catch((e) => msg(e.message));
  }, []);
  function logout() {
    db?.auth.signOut().then(() => location.reload());
  }
  if (!data)
    return (
      <div className="editor">
        <h2>Portfolio studio</h2>
        <p role="status">{message}</p>
        {db &&
          (signedIn ? (
            <button onClick={logout}>Sign out</button>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const form = event.currentTarget;
                const credentials = new FormData(form);
                const email =
                  loginEmail || String(credentials.get("email")).trim();
                const password = String(credentials.get("password"));
                if (!db || busy) return;
                wait(true);
                msg("Signing in…");
                db.auth
                  .signInWithPassword({ email, password })
                  .then(({ error }) => {
                    if (error) {
                      msg(
                        error.status === 429
                          ? "Too many attempts. Please wait and try again."
                          : "Sign-in failed. Check your credentials.",
                      );
                      wait(false);
                      return;
                    }
                    location.reload();
                  })
                  .catch(() => {
                    msg("Unable to connect. Try again.");
                    wait(false);
                  });
              }}
            >
              {loginEmail ? (
                <input
                  type="hidden"
                  autoComplete="username"
                  name="email"
                  value={loginEmail}
                />
              ) : (
                <label>
                  Owner email
                  <input
                    type="email"
                    autoComplete="username"
                    name="email"
                    required
                  />
                </label>
              )}
              <label>
                Admin password
                <input
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  required
                />
              </label>
              <button type="submit" disabled={busy}>
                Sign in
              </button>
            </form>
          ))}
      </div>
    );
  if (preview)
    return (
      <>
        <button
          className="fixed top-0 left-0 z-10 bg-black text-white p-2"
          onClick={() => show(false)}
        >
          ← Edit
        </button>
        <Portfolio data={data} />
      </>
    );
  function change() {
    set(structuredClone(data!));
    msg("Unsaved changes");
  }
  async function run(fn: () => Promise<void>) {
    wait(true);
    try {
      await fn();
    } catch (e) {
      msg(String(e));
    } finally {
      wait(false);
    }
  }
  function field(
    label: string,
    value: string,
    update: (v: string) => void,
    type = "text",
  ) {
    const props = {
      value,
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => {
        update(e.target.value);
        change();
      },
    };
    return (
      <label>
        {label}
        {type === "area" ? (
          <textarea rows={4} {...props} />
        ) : (
          <input type={type} {...props} />
        )}
      </label>
    );
  }
  function files(
    label: string,
    apply: (urls: string[]) => void,
    multiple = false,
    pdf = false,
  ) {
    return (
      <label>
        {label}
        <input
          type="file"
          multiple={multiple}
          accept={pdf ? "application/pdf" : "image/png,image/jpeg,image/webp"}
          onChange={(e) => {
            const list = Array.from(e.target.files || []);
            e.target.value = "";
            if (list.length)
              run(async () => {
                apply(await Promise.all(list.map(upload)));
                change();
              });
          }}
        />
      </label>
    );
  }
  function move(list: unknown[], i: number, remove = true) {
    function swap(j: number) {
      [list[i], list[j]] = [list[j], list[i]];
      change();
    }
    return (
      <div>
        <button disabled={!i} onClick={() => swap(i - 1)}>
          ↑ Move up
        </button>
        <button disabled={i === list.length - 1} onClick={() => swap(i + 1)}>
          ↓ Move down
        </button>
        {remove && (
          <button
            onClick={() => {
              list.splice(i, 1);
              change();
            }}
          >
            Remove
          </button>
        )}
      </div>
    );
  }
  const p = data.profile;
  return (
    <div className="editor">
      <div className="sticky top-0 bg-white py-2 z-10 border-b">
        <button disabled={busy} onClick={() => show(true)}>
          Preview
        </button>
        <button
          className="bg-blue-700 text-white"
          disabled={busy}
          onClick={() =>
            run(async () => {
              if (db) {
                const { error } = await db
                  .from("portfolio")
                  .upsert({ id: 1, content: data });
                if (error) throw Error(error.message);
              } else if (local)
                localStorage.setItem("portfolio", JSON.stringify(data));
              msg(local ? "Saved in this browser" : "Published");
            })
          }
        >
          {local ? "Save locally" : "Publish"}
        </button>
        {db && <button onClick={logout}>Sign out</button>}
        <span role="status">{busy ? "Working…" : message}</span>
      </div>
      <h2>Portfolio studio</h2>
      <p>
        {local
          ? "Development preview · Changes stay in this browser. Use small files."
          : "Uploads are public immediately. Only upload files you want to share."}
      </p>
      <fieldset disabled={busy}>
        <details open>
          <summary>Profile</summary>
          {Object.entries(p).map(([k, v]) => (
            <div key={k}>
              {field(
                k,
                v,
                (x) => (p[k as keyof typeof p] = x),
                ["paper", "accent"].includes(k) ? "color" : "text",
              )}
              {(k === "photo" || k === "resume") &&
                files(
                  "Upload " + k,
                  (urls) => (p[k] = urls[0]),
                  false,
                  k === "resume",
                )}
            </div>
          ))}
        </details>
        {data.sections.map((s, i) => (
          <details key={i}>
            <summary>{s.label || "Section"}</summary>
            {field("Section name", s.label, (x) => (s.label = x))}
            <label>
              <input
                type="checkbox"
                checked={s.visible}
                onChange={() => {
                  s.visible = !s.visible;
                  change();
                }}
              />{" "}
              Show on homepage
            </label>
            {field("Ticket colour", s.color, (x) => (s.color = x), "color")}
            <label>
              Illustration
              <select
                value={s.icon}
                onChange={(e) => {
                  s.icon = e.target.value;
                  change();
                }}
              >
                {icons.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>
            {move(data.sections, i, false)}
            {s.items.map((v, j) => (
              <section key={j}>
                {field(
                  s.id === "case" ? "Role" : "Title",
                  v.title,
                  (x) => (v.title = x),
                )}
                {s.id === "case" &&
                  (
                    ["company", "kind", "dates", "location", "skills"] as const
                  ).map((k, n) => (
                    <div key={k}>
                      {field(
                        [
                          "Company",
                          "Type (Internship, full-time…)",
                          "Dates or present",
                          "Location / remote",
                          "Technologies",
                        ][n],
                        v[k] || "",
                        (x) => (v[k] = x),
                      )}
                    </div>
                  ))}
                {field(
                  "Description",
                  v.description,
                  (x) => (v.description = x),
                  "area",
                )}
                {field("Link", v.url, (x) => (v.url = x))}
                {files(
                  "Attach public PDF as link",
                  (a) => (v.url = a[0]),
                  false,
                  true,
                )}
                {s.id === "computer" &&
                  field("GitHub repository", v.repo || "", (x) => (v.repo = x))}
                {v.images.map((a, k) => (
                  <div className="bg-orange-50 p-3" key={k}>
                    <img width="160" src={a.src} alt="Preview" />
                    {field(
                      "Figure " + (k + 1) + " caption",
                      a.caption,
                      (x) => (a.caption = x),
                    )}
                    {files("Replace image", (urls) => (a.src = urls[0]))}
                    {move(v.images, k)}
                  </div>
                ))}
                {files(
                  "Add screenshots or images",
                  (urls) =>
                    urls.forEach((src) => v.images.push({ src, caption: "" })),
                  true,
                )}
                {move(s.items, j)}
              </section>
            ))}
            <button
              onClick={() => {
                s.items.push(entry());
                change();
              }}
            >
              + Add {s.id === "case" ? "experience" : "entry"}
            </button>
          </details>
        ))}
      </fieldset>
    </div>
  );
}
