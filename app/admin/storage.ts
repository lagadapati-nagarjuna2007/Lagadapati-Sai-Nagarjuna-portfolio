import {
  combineChunks, createChunks, isChunkLike, parseCookieHeader,
  serializeCookieHeader, stringFromBase64URL, stringToBase64URL,
} from "@supabase/ssr";

// Use the same storage key and recovery flow as the existing Supabase client.
// Only the admin browser client needs access to this session.
function write(name: string, value: string, maxAge: number) {
  document.cookie = serializeCookieHeader(name, value, {
    path: "/admin",
    sameSite: "lax",
    secure: location.protocol === "https:",
    maxAge,
  });
}

function clearLegacy(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Cookies can be available even when local storage is disabled.
  }
}

function removeItem(key: string) {
  for (const { name } of parseCookieHeader(document.cookie)) {
    if (isChunkLike(name, key)) write(name, "", 0);
  }
  clearLegacy(key);
}

async function readCookies(key: string) {
  const cookies = new Map(parseCookieHeader(document.cookie).map(c => [c.name, c.value]));
  const encoded = await combineChunks(key, name => cookies.get(name));
  return encoded ? stringFromBase64URL(encoded) : null;
}

async function setItem(key: string, value: string) {
  const parts = createChunks(key, stringToBase64URL(value));
  for (const { name } of parseCookieHeader(document.cookie)) {
    if (isChunkLike(name, key) && !parts.some(p => p.name === name)) write(name, "", 0);
  }
  for (const part of parts) write(part.name, part.value, 30 * 86400);
  if (await readCookies(key) !== value) {
    throw new Error("Admin cookies unavailable");
  }
  clearLegacy(key);
}

async function getItem(key: string) {
  try {
    const value = await readCookies(key);
    if (value) return value;
  } catch {
    removeItem(key);
    return null;
  }
  let legacy;
  try {
    legacy = localStorage.getItem(key);
  } catch {
    return null;
  }
  if (legacy) await setItem(key, legacy);
  return legacy;
}

export const adminStorage = { getItem, setItem, removeItem };
