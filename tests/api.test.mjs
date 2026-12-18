import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";

const PORT = 3123;
const BASE = `http://127.0.0.1:${PORT}`;

let server;

async function waitForServer() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`${BASE}/`);
      if (res.ok) return;
    } catch {
      // Wait
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error("Server did not start in time");
}

test.before(async () => {
  server = spawn("npx", ["next", "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    stdio: "ignore",
  });
  await waitForServer();
});

test.after(() => {
  if (server) server.kill("SIGTERM");
});

test("SSR routes return 200 with TOE CINEMA content", async () => {
  const home = await fetch(`${BASE}/`);
  assert.equal(home.status, 200);
  const homeHtml = await home.text();
  assert.match(homeHtml, /Solaris Echo/);

  const watch = await fetch(`${BASE}/watch/solaris-echo`);
  assert.equal(watch.status, 200);

  const shorts = await fetch(`${BASE}/shorts`);
  assert.equal(shorts.status, 200);

  const creator = await fetch(`${BASE}/creator/ariavance`);
  assert.equal(creator.status, 200);
});

test("Search API filters movies, series, and creators", async () => {
  const res = await fetch(`${BASE}/api/search?q=solaris`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(data.movies.some((m) => m.slug === "solaris-echo"));
});

test("Auth, Watchlist, Likes, Comments, Upload Declaration, and Admin RBAC", async () => {
  // 1. Register a new creator
  const unique = Date.now();
  const regRes = await fetch(`${BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: `test_${unique}@toecinema.ai`,
      password: "Password123!",
      name: "Test Filmmaker",
      username: `testfilm_${unique}`,
    }),
  });
  assert.equal(regRes.status, 201);
  const cookie = regRes.headers.get("set-cookie")?.split(";")[0] || "";
  assert.ok(cookie.includes("toe_cinema_session="));

  // 2. Toggle Watchlist
  const wlRes = await fetch(`${BASE}/api/watchlist`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({ contentId: "cnt_solaris" }),
  });
  assert.equal(wlRes.status, 200);
  const wlData = await wlRes.json();
  assert.equal(wlData.saved, true);

  // 3. Toggle Like
  const lkRes = await fetch(`${BASE}/api/likes`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({ contentId: "cnt_solaris" }),
  });
  assert.equal(lkRes.status, 200);
  const lkData = await lkRes.json();
  assert.equal(lkData.liked, true);

  // 4. Enforce AI Content Declaration on /api/content
  const badPublish = await fetch(`${BASE}/api/content`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({ title: "No Decl", description: "Missing checks" }),
  });
  assert.equal(badPublish.status, 400);

  // 5. Non-admin cannot access /api/admin
  const forbiddenAdmin = await fetch(`${BASE}/api/admin`, {
    headers: { Cookie: cookie },
  });
  assert.equal(forbiddenAdmin.status, 403);

  // 6. Admin login succeeds on /api/admin
  const adminLogin = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "admin@toecinema.ai", password: "Admin@2026!" }),
  });
  assert.equal(adminLogin.status, 200);
  const adminCookie = adminLogin.headers.get("set-cookie")?.split(";")[0] || "";
  const adminRes = await fetch(`${BASE}/api/admin`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(adminRes.status, 200);
  const adminData = await adminRes.json();
  assert.ok(adminData.analytics.totalContent >= 12);
});
