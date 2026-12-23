import { test } from "node:test";
import assert from "node:assert/strict";
import { buildApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { decide, readAccessKeys, readEnforceMode, routeLevel, levelFromAuthorization } from "../src/access.js";

const KEYS = {
  PIDIRECTOR_KEY_VIEW: "key-view",
  PIDIRECTOR_KEY_CONTENT_CREATION: "key-content",
  PIDIRECTOR_KEY_OPERATE: "key-operate",
  PIDIRECTOR_KEY_SETUP: "key-setup",
  PIDIRECTOR_KEY_ADMIN: "key-admin",
};

function appFor(mode: "off" | "log" | "on") {
  const config = { ...loadConfig({ PIDIRECTOR_MODE: "advisory", ...KEYS }), access: { mode, keys: readAccessKeys(KEYS, "PIDIRECTOR") } };
  return buildApp(config).app;
}

const bearer = (key: string) => ({ authorization: `Bearer ${key}` });

test("pidirector access: flag, keys, classes", () => {
  assert.equal(readEnforceMode({}, "PIDIRECTOR"), "off");
  const keys = readAccessKeys(KEYS, "PIDIRECTOR");
  assert.equal(levelFromAuthorization("Bearer key-operate", keys), "operate");
  assert.equal(routeLevel("POST", "/api/v1/start"), "operate");
  assert.equal(routeLevel("DELETE", "/api/v1/steer/notes/:id"), "setup");
  assert.equal(decide("POST", "/api/v1/start", "Bearer key-content", keys).status, 403);
});

test("pidirector access off and log: unchanged for the caller", async (t) => {
  const off = appFor("off");
  t.after(() => off.close());
  assert.notEqual((await off.inject({ method: "POST", url: "/api/v1/stop" })).statusCode, 401);
  const log = appFor("log");
  t.after(() => log.close());
  assert.notEqual((await log.inject({ method: "POST", url: "/api/v1/stop" })).statusCode, 401);
});

test("pidirector access on: levels enforced; health open", async (t) => {
  const app = appFor("on");
  t.after(() => app.close());
  assert.equal((await app.inject({ method: "GET", url: "/health" })).statusCode, 200);
  assert.equal((await app.inject({ method: "POST", url: "/api/v1/stop" })).statusCode, 401);
  assert.equal((await app.inject({ method: "POST", url: "/api/v1/steer", headers: bearer("key-view"), payload: {} })).statusCode, 403);
  assert.equal((await app.inject({ method: "DELETE", url: "/api/v1/steer/notes/x", headers: bearer("key-content") })).statusCode, 403);
  const ok = await app.inject({ method: "POST", url: "/api/v1/stop", headers: bearer("key-operate") });
  assert.notEqual(ok.statusCode, 401);
  assert.notEqual(ok.statusCode, 403);
});
