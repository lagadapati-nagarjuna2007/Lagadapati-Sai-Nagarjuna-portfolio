import { adminStorage } from "./admin/storage";
import { createClient } from "@supabase/supabase-js";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const admin = typeof window !== "undefined" && /^\/admin(?:\/|$)/.test(location.pathname);
export const db = url && key ? createClient(url, key, {
  auth: admin
    ? { storage: adminStorage, persistSession: true, autoRefreshToken: true }
    : { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
}) : null;
export const local = !url && !key && process.env.NODE_ENV === "development";
export const profile = {
  name: "Sai Nagarjuna",
  caption: "AI & Full Stack Developer",
  logo: "SN.",
  status: "Open to Internships",
  photo: "",
  resume: "",
  email: "",
  github: "https://github.com/lagadapati-nagarjuna2007",
  linkedin: "",
  paper: "#fff9ed",
  accent: "#2348ec",
};
export type Entry = {
  title: string;
  description: string;
  url: string;
  company?: string;
  kind?: string;
  dates?: string;
  location?: string;
  skills?: string;
  repo?: string;
  images: { src: string; sideSrc?: string; caption: string }[];
};
export const entry = (title = "", description = "", url = ""): Entry => ({
  title,
  description,
  url,
  images: [],
});
function section(
  icon: string,
  label: string,
  color: string,
  ...items: Entry[]
) {
  return { id: icon, icon, label, color, visible: true, items };
}
export const initial = {
  profile,
  sections: [
    section(
      "person",
      "About Me",
      "#ffe37c",
      entry(
        "Hello!",
        "I’m a third-year Computer Science student specializing in AI. I build tools for online meetings, interview preparation and learning.",
      ),
    ),
    section(
      "tools",
      "Skills",
      "#e1cbff",
      entry("Languages", "C++, Python, C, JavaScript, SQL"),
      entry("Web development", "React, Node.js, Express, PostgreSQL, Supabase"),
      entry("AI", "Groq, Whisper, MediaPipe, NVIDIA NIM"),
    ),
    section(
      "computer",
      "Projects",
      "#a9e1ff",
      entry(
        "Meetly AI",
        "Video meetings with a transcript-based AI assistant and downloadable notes. Tested with 72 students.",
      ),
      entry(
        "Interview OS",
        "Practice HR interviews, aptitude, verbal reasoning and coding questions.",
      ),
      entry(
        "YouTube AI Quiz Generator",
        "Turn YouTube videos into practice quizzes.",
      ),
    ),
    section("case", "Experience", "#ffbba6"),
    section(
      "books",
      "Education",
      "#d7f99d",
      entry(
        "B.Tech · Computer Science and Engineering",
        "Artificial Intelligence",
      ),
    ),
    section("cup", "Achievements", "#ffd29d"),
    section("certificate", "Certificates", "#ffc3d7"),
    section("code", "Coding Profiles", "#b9c8ff"),
  ],
};
export type Data = typeof initial;
export function safe(link?: string) {
  return link && /^https?:\/\//i.test(link) ? link : undefined;
}
export async function read(): Promise<Data> {
  if (db) {
    const { data, error } = await db
      .from("portfolio")
      .select("content")
      .eq("id", 1)
      .maybeSingle();
    if (error) throw error;
    return data?.content ?? initial;
  }
  return local
    ? (JSON.parse(localStorage.getItem("portfolio") || "null") ?? initial)
    : initial;
}
