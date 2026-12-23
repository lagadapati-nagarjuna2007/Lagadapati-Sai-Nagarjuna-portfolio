"use client";
import { Eye, EyeOff, Pencil, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { db, local, read, entry, Data } from "../data";
import { Portfolio, icons } from "../portfolio";

function ImagePicker({
  figure,
  side = false,
  addLabel = "Add More Screenshots",
  onPick,
}: {
  figure?: number | string;
  side?: boolean;
  addLabel?: string;
  onPick: (files: File[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const label = side
    ? "Add side-by-side image to Figure " + figure
    : figure
      ? "Replace image for Figure " + figure
      : addLabel;
  return (
    <>
      <input
        ref={input}
        type="file"
        style={{ display: "none" }}
        accept="image/png,image/jpeg,image/webp"
        multiple={!figure}
        onChange={(e) => {
          const files = Array.from(e.currentTarget.files ?? []);
          e.currentTarget.value = "";
          if (files.length) onPick(files);
        }}
      />
      <button
        type="button"
        aria-label={label}
        title={label}
        onClick={() => input.current?.click()}
        className={
          side
            ? "flex min-h-16 flex-col items-center justify-center gap-1 border-dashed bg-white text-sm font-semibold text-blue-700 hover:bg-blue-50"
            : figure
              ? "absolute right-1 top-1 grid size-11 place-items-center bg-white text-slate-900 shadow-md hover:bg-blue-50"
              : "flex w-full min-h-12 items-center justify-center gap-2 bg-blue-700 font-bold text-white hover:bg-blue-800"
        }
      >
        {side ? (
          <>
            <Plus size={22} aria-hidden />
            Side by side
          </>
        ) : figure ? (
          <Pencil size={18} aria-hidden />
        ) : (
          <>
            <Plus size={20} aria-hidden />
            {label}
          </>
        )}
      </button>
    </>
  );
}

async function upload(file: File) {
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
function PasswordField({ name, label }: { name: string; label: string }) {
  const [shown, toggle] = useState(false);
  const action = shown ? "Hide" : "Show";
  return (
    <div className="my-4">
      <label htmlFor={name}>{label}</label>
      <div className="flex items-center gap-2">
        <input
          className="min-w-0"
          type={shown ? "text" : "password"}
          name={name}
          id={name}
          required
          autoComplete={
            name === "password" ? "current-password" : "new-password"
          }
        />
        <button
          type="button"
          className="flex items-center gap-1"
          aria-label={action + " " + label.toLowerCase()}
          aria-controls={name}
          onClick={() => toggle(!shown)}
        >
          {shown ? (
            <EyeOff aria-hidden size={18} />
          ) : (
            <Eye aria-hidden size={18} />
          )}
          {action}
        </button>
      </div>
    </div>
  );
}
function Login() {
  const [forgot, mode] = useState(false),
    [pending, wait] = useState(false),
    [feedback, msg] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!db || pending) return;
        const values = new FormData(e.currentTarget);
        const email = loginEmail || String(values.get("email")).trim();
        wait(true);
        msg("");
        try {
          if (forgot) {
            const { error } = await db.auth.resetPasswordForEmail(email, {
              redirectTo: location.origin + "/admin?reset=1",
            });
            if (error)
              msg(
                error.status === 429
                  ? "Please wait before requesting another email."
                  : "Could not request a reset. Please try again later.",
              );
            else
              msg(
                "If the account exists, check the inbox and spam folder for a reset link.",
              );
          } else {
            const { error } = await db.auth.signInWithPassword({
              email,
              password: String(values.get("password")),
            });
            if (!error) {
              location.replace("/admin");
              return;
            }
            msg(
              error.status === 429
                ? "Too many attempts. Try again later."
                : "Sign-in failed. Check your credentials.",
            );
          }
        } catch {
          msg(
            "Check your connection and allow cookies for this site, then retry.",
          );
        } finally {
          wait(false);
        }
      }}
    >
      {!loginEmail && (
        <label>
          Owner email
          <input type="email" name="email" autoComplete="username" required />
        </label>
      )}
      {forgot ? (
        <p className="my-4">Send a password reset link to the owner’s email.</p>
      ) : (
        <>
          <PasswordField label="Admin password" name="password" />
          <p className="mb-3 text-sm">
            This browser remembers your session. Sign out on shared devices.
          </p>
        </>
      )}
      <button
        className="bg-blue-700 text-white"
        disabled={pending}
        type="submit"
      >
        {pending ? "Please wait…" : forgot ? "Send reset link" : "Sign in"}
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          mode(!forgot);
          msg("");
        }}
      >
        {forgot ? "Back to sign in" : "Forgot password?"}
      </button>
      <p role="status">{feedback}</p>
    </form>
  );
}
function Reset({ close }: { close: () => void }) {
  const [pending, wait] = useState(false),
    [feedback, msg] = useState(""),
    [saved, done] = useState(false);
  return (
    <div className="editor">
      <h2>Set a new password</h2>
      {saved ? (
        <>
          <p role="status">
            Password updated. You can now use your new password.
          </p>
          <button onClick={close}>Continue to dashboard</button>
        </>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!db || pending) return;
            const fields = new FormData(e.currentTarget),
              password = String(fields.get("newPassword"));
            if (password !== fields.get("confirmPassword"))
              return msg("Passwords do not match.");
            if (password.length < 12) return msg("Use at least 12 characters.");
            wait(true);
            msg("");
            try {
              const { error } = await db.auth.updateUser({ password });
              if (error)
                msg(
                  error.code === "same_password"
                    ? "Choose a different password."
                    : error.code === "weak_password"
                      ? "Choose a stronger password."
                      : "Could not update the password. Request a fresh link and try again.",
                );
              else done(true);
            } catch {
              msg("Unable to connect. Try again.");
            } finally {
              wait(false);
            }
          }}
        >
          <p>Use at least 12 characters.</p>
          <PasswordField label="New password" name="newPassword" />
          <PasswordField label="Confirm password" name="confirmPassword" />
          <button className="bg-blue-700 text-white" disabled={pending}>
            Update password
          </button>
          <button type="button" disabled={pending} onClick={close}>
            Cancel
          </button>
          <p role="status">{feedback}</p>
        </form>
      )}
    </div>
  );
}
export default function Admin() {
  const [reset, showReset] = useState(false);
  function closeReset() {
    if (!data) {
      location.replace("/admin");
      return;
    }
    showReset(false);
  }
  const [signedIn, setSignedIn] = useState(false);
  const [data, set] = useState<Data>(),
    [message, msg] = useState("Loading…"),
    [preview, show] = useState(false),
    [busy, wait] = useState(false);
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(location.search);
    const hash = new URLSearchParams(location.hash.slice(1));
    const recovery =
      params.get("reset") === "1" || hash.get("type") === "recovery";
    const invalid = hash.has("error") || params.has("error");
    const listener = db?.auth.onAuthStateChange((event) => {
      if (active && event === "PASSWORD_RECOVERY") showReset(true);
      if (active && event === "SIGNED_OUT") {
        active = false;
        set(undefined);
        showReset(false);
        setSignedIn(false);
        msg("Sign in with your owner account.");
      }
    });
    async function load() {
      if (db) {
        const {
          data: { session },
        } = await db.auth.getSession();
        if (!active) return;
        if (!session) {
          msg(
            recovery || invalid
              ? "This reset link is invalid or expired. Request a new one."
              : "Sign in with your owner account.",
          );
          return;
        }
        setSignedIn(true);
        const { data: owner, error } = await db.rpc("is_portfolio_owner");
        if (!active) return;
        if (error || !owner)
          return msg(
            "Owner access required. Check your account and database setup.",
          );
        if (recovery && !invalid) showReset(true);
      } else if (!local) return msg("Configure Supabase to enable publishing.");
      const content = await read();
      if (active) {
        set(content);
        msg("");
      }
    }
    load().catch(() => {
      if (active) msg("Could not open the dashboard. Please refresh.");
    });
    return () => {
      active = false;
      listener?.data.subscription.unsubscribe();
    };
  }, []);
  function logout() {
    db?.auth
      .signOut({ scope: "local" })
      .then(({ error }) => {
        if (error) msg("Could not sign out. Check your connection and retry.");
        else location.replace("/admin");
      })
      .catch(() => msg("Could not sign out. Please retry."));
  }
  if (reset && data && signedIn)
    return (
      <Reset
        close={() => {
          history.replaceState(history.state, "", "/admin");
          closeReset();
        }}
      />
    );
  if (!data)
    return (
      <div className="editor">
        <h2>Portfolio studio</h2>
        <p role="status">{message}</p>
        {db &&
          message !== "Loading…" &&
          (signedIn ? <button onClick={logout}>Sign out</button> : <Login />)}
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
  function uploadFiles(list: File[], apply: (urls: string[]) => void) {
    if (!list.length) return;
    run(async () => {
      if (list.some((file) => file.size > 5 * 1024 * 1024))
        throw Error("Limit each file to 5 MB.");
      apply(await Promise.all(list.map(upload)));
      change();
    });
  }
  function files(label: string, apply: (urls: string[]) => void, pdf = false) {
    return (
      <label>
        {label}
        <input
          type="file"
          accept={pdf ? "application/pdf" : "image/png,image/jpeg,image/webp"}
          onChange={(e) => {
            const list = Array.from(e.target.files || []);
            e.target.value = "";
            uploadFiles(list, apply);
          }}
        />
      </label>
    );
  }
  function move(
    list: unknown[],
    i: number,
    remove = true,
    removeLabel = "Remove",
  ) {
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
            {removeLabel}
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
        {db && (
          <button disabled={busy} onClick={() => showReset(true)}>
            Change password
          </button>
        )}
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
                  true,
                )}
                {s.id === "computer" &&
                  field("GitHub repository", v.repo || "", (x) => (v.repo = x))}
                <div className="my-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <strong>
                      {s.id === "computer" ? "Project screenshots" : "Images"}
                    </strong>
                    <span className="text-sm text-slate-600" aria-live="polite">
                      {v.images.length}{" "}
                      {v.images.length === 1 ? "image" : "images"}
                    </span>
                  </div>
                  {v.images.map((a, k) => (
                    <div
                      key={k}
                      className="rounded-xl border border-amber-200 bg-orange-50 p-3"
                    >
                      <div className="grid grid-cols-2 gap-2">
                        {(["src", "sideSrc"] as const).map((key, index) => {
                          const src = a[key];
                          if (!src)
                            return (
                              <ImagePicker
                                key={key}
                                figure={k + 1}
                                side
                                onPick={(list) =>
                                  uploadFiles(list, ([url]) => {
                                    a.sideSrc = url;
                                  })
                                }
                              />
                            );
                          return (
                            <div key={key} className="relative min-w-0">
                              <img
                                src={src}
                                className="w-full min-h-16 max-h-52 rounded-lg bg-white object-contain"
                                alt={
                                  "Figure " +
                                  (k + 1) +
                                  (index ? " second" : "") +
                                  " preview"
                                }
                              />
                              <ImagePicker
                                figure={
                                  index ? k + 1 + " (second image)" : k + 1
                                }
                                onPick={(list) =>
                                  uploadFiles(list, ([url]) => {
                                    a[key] = url;
                                  })
                                }
                              />
                              {a.sideSrc && (
                                <button
                                  type="button"
                                  className="w-full text-sm"
                                  onClick={() => {
                                    if (!index && a.sideSrc) a.src = a.sideSrc;
                                    delete a.sideSrc;
                                    change();
                                  }}
                                >
                                  Remove {index ? "right" : "left"} image
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      {field(
                        "Figure " + (k + 1) + " caption",
                        a.caption,
                        (x) => (a.caption = x),
                      )}
                      {move(
                        v.images,
                        k,
                        true,
                        a.sideSrc ? "Remove both" : "Remove",
                      )}
                    </div>
                  ))}
                  <ImagePicker
                    addLabel={
                      s.id === "computer"
                        ? "Add More Screenshots"
                        : "Add Images"
                    }
                    onPick={(list) =>
                      uploadFiles(list, (urls) => {
                        v.images.push(
                          ...urls.map((src) => ({ src, caption: "" })),
                        );
                      })
                    }
                  />
                  <p className="text-sm text-slate-600">
                    Use + Side by side to share a caption. Add more images below
                    as separate figures. PNG, JPG or WebP, up to 5 MB each.
                  </p>
                </div>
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
