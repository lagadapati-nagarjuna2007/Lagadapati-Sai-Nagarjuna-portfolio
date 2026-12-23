"use client";
import { useEffect, useState, useRef } from "react";
import { motion, MotionConfig } from "framer-motion";
import {
  ArrowUpRight,
  ArrowLeft,
  Mail,
  Download,
  Sun,
  Moon,
  BriefcaseBusiness,
  Terminal,
  Send,
  X,
} from "lucide-react";
import { Data, read, initial, safe, db } from "./data";

const art: Record<string, number[]> = {
  person: [595, 77, 345, 131],
  tools: [1145, 81, 285, 135],
  computer: [623, 308, 310, 131],
  books: [1110, 312, 350, 130],
  cup: [591, 536, 349, 126],
  certificate: [1114, 535, 348, 129],
};
export const icons = [...Object.keys(art), "case", "code"];
function Art({ icon }: { icon: string }) {
  if (!art[icon]) return icon === "case" ? <BriefcaseBusiness /> : <Terminal />;
  const [x, y, w, h] = art[icon];
  return (
    <i
      style={{
        aspectRatio: w + "/" + h,
        backgroundSize: (1586 / w) * 100 + "% auto",
        backgroundPosition:
          (x / (1586 - w)) * 100 + "% " + (y / (992 - h)) * 100 + "%",
      }}
    />
  );
}
export default function Home() {
  const [data, set] = useState<Data | null>(db ? null : initial),
    [failed, fail] = useState(false);
  useEffect(() => {
    read()
      .then(set)
      .catch(() => fail(true));
  }, []);
  useEffect(() => {
    if (data) document.title = data.profile.name + " · " + data.profile.caption;
  }, [data]);
  if (!data && !failed) return <main>Loading…</main>;
  return failed || !data ? (
    <p>Couldn’t load portfolio. Please refresh.</p>
  ) : (
    <Portfolio data={data} />
  );
}
export function Portfolio({ data }: { data: Data }) {
  const p = data.profile;
  const [active, select] = useState(-1),
    [item, detail] = useState(-1),
    [dark, toggle] = useState(false);
  const section = data.sections[active],
    current = section?.items[item];
  const dialog = useRef<HTMLDialogElement>(null),
    panel = useRef<HTMLDivElement>(null);
  const [photo, zoom] = useState("");
  function open(index: number, n = -1) {
    select(index);
    detail(n);
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      panel.current?.scrollTo(0, 0);
      if (matchMedia("(max-width: 760px)").matches)
        panel.current?.scrollIntoView({ block: "start" });
    });
  }
  const links = [
    ["GitHub", safe(p.github), "◉"],
    ["LinkedIn", safe(p.linkedin), "in"],
    [
      "Resume",
      safe(p.resume) ||
        (p.resume.startsWith("data:application/pdf;base64,")
          ? p.resume
          : undefined),
      <Download key="d" />,
    ],
    ["Contact", p.email ? "mailto:" + p.email : undefined, <Mail key="m" />],
  ] as const;
  return (
    <MotionConfig reducedMotion="user">
      <main
        className={dark ? "night" : ""}
        style={
          { "--accent": p.accent, "--paper": p.paper } as React.CSSProperties
        }
      >
        <div className="frame">
          <header>
            <b>{p.logo}</b>
            <div className="plane">
              <svg viewBox="0 0 240 42">
                <path
                  d="M1 29 Q54 1 91 25 C156 66 147 -16 112 12 S180 47 236 14"
                  fill="none"
                  stroke="currentColor"
                  strokeDasharray="5 5"
                  strokeWidth="2"
                />
              </svg>
              <Send />
            </div>
            {p.status && <span>{p.status}</span>}
            <button aria-label="Toggle theme" onClick={() => toggle(!dark)}>
              {dark ? <Sun /> : <Moon />}
            </button>
          </header>
          <div className="spread">
            <aside>
              {safe(p.photo) || p.photo.startsWith("data:image/") ? (
                <img className="portrait" src={p.photo} alt={p.name} />
              ) : (
                <div
                  className="portrait sample"
                  role="img"
                  aria-label="Sample portrait"
                />
              )}
              <h1>{p.name}</h1>
              <p>{p.caption}</p>
              <nav>
                {links.map(([label, url, icon]) =>
                  url ? (
                    <a
                      key={label}
                      download={
                        url.startsWith("data:") ? "resume.pdf" : undefined
                      }
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {icon} {label}
                    </a>
                  ) : (
                    <button key={label} disabled title="Link not configured">
                      {icon} {label}
                    </button>
                  ),
                )}
              </nav>
            </aside>
            <div
              className="panel"
              ref={panel}
              tabIndex={-1}
              onKeyDown={(e) => {
                if (e.key === "Escape" && !dialog.current?.open)
                  open(current ? active : -1);
              }}
            >
              {!section ? (
                <div className="tickets">
                  {data.sections.map(
                    (s, i) =>
                      s.visible && (
                        <button
                          key={i}
                          style={{ backgroundColor: s.color }}
                          onClick={() => open(i)}
                        >
                          <ArrowUpRight />
                          <Art icon={s.icon} />
                          <span>{s.label}</span>
                        </button>
                      ),
                  )}
                </div>
              ) : (
                <motion.article
                  key={active + "-" + item}
                  initial={{ opacity: 0, rotateX: -12, y: 10 }}
                  animate={{ opacity: 1, rotateX: 0, y: 0 }}
                  transition={{ duration: 0.24 }}
                >
                  <button
                    className="back"
                    onClick={() => open(current ? active : -1)}
                  >
                    <ArrowLeft /> {current ? section.label : "Home"}
                  </button>
                  <h2 style={{ background: section.color }}>
                    {current?.title || section.label}
                  </h2>
                  {!section.items.length && <p>No entries yet.</p>}
                  {section.items.map((v, j) =>
                    current && item !== j ? null : (
                      <section key={j}>
                        {!current && <h3>{v.title}</h3>}
                        {section.id === "computer" && !current ? (
                          <button
                            className="back"
                            onClick={() => open(active, j)}
                          >
                            View details <ArrowUpRight />
                          </button>
                        ) : (
                          <>
                            <strong>
                              {[v.company, v.kind, v.dates, v.location]
                                .filter(Boolean)
                                .join(" · ")}
                            </strong>
                            <p>{v.description}</p>
                            {v.skills && <p>{v.skills}</p>}
                            {v.images.map((a, k) => (
                              <figure key={k}>
                                <div
                                  className={
                                    a.sideSrc
                                      ? "grid grid-cols-2 items-center gap-2 sm:gap-3"
                                      : undefined
                                  }
                                >
                                  {[a.src, a.sideSrc].map(
                                    (src, index) =>
                                      src && (
                                        <button
                                          key={index}
                                          type="button"
                                          className={
                                            a.sideSrc
                                              ? "min-w-0 cursor-zoom-in"
                                              : "cursor-zoom-in"
                                          }
                                          aria-label={
                                            "Enlarge Figure " +
                                            (k + 1) +
                                            (a.sideSrc
                                              ? ", image " + (index + 1)
                                              : "")
                                          }
                                          onClick={() => {
                                            zoom(src);
                                            dialog.current?.showModal();
                                          }}
                                        >
                                          <img
                                            className={
                                              a.sideSrc
                                                ? "w-full object-contain"
                                                : undefined
                                            }
                                            src={src}
                                            alt={
                                              a.caption || "Figure " + (k + 1)
                                            }
                                          />
                                        </button>
                                      ),
                                  )}
                                </div>
                                <figcaption>
                                  Fig {k + 1}
                                  {a.caption && " – " + a.caption}
                                </figcaption>
                              </figure>
                            ))}
                            {(safe(v.url) ||
                              v.url.startsWith(
                                "data:application/pdf;base64,",
                              )) && (
                              <a
                                download={
                                  v.url.startsWith("data:")
                                    ? "attachment.pdf"
                                    : undefined
                                }
                                href={v.url}
                                target="_blank"
                                rel="noreferrer"
                              >
                                Open link ↗
                              </a>
                            )}{" "}
                            {safe(v.repo) && (
                              <a href={v.repo} target="_blank" rel="noreferrer">
                                GitHub ↗
                              </a>
                            )}
                          </>
                        )}
                      </section>
                    ),
                  )}
                </motion.article>
              )}
            </div>
          </div>
        </div>
        <dialog ref={dialog} onClick={() => dialog.current?.close()}>
          <button aria-label="Close">
            <X />
          </button>
          {photo && <img src={photo} alt="Enlarged preview" />}
        </dialog>
      </main>
    </MotionConfig>
  );
}
