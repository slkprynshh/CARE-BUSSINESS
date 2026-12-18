import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import {
  createAuthMiddleware,
  createRateLimiter,
  getSafeRedirectPath,
  isSafeRedirectPath,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  ROUTE_TO_PAGE,
  validateEmail,
  validatePassword,
  validateRegistrationInput,
} from "./authCore.mjs";

function makeReq(method, url, body = null, headers = {}) {
  const stream = Readable.from(body ? [JSON.stringify(body)] : []);
  stream.method = method;
  stream.url = url;
  stream.headers = headers;
  stream.socket = { remoteAddress: "127.0.0.1" };
  return stream;
}

function makeRes() {
  return {
    statusCode: 0,
    headers: {},
    body: "",
    writeHead(code, hdrs) {
      this.statusCode = code;
      this.headers = hdrs;
    },
    end(txt) {
      this.body = txt || "";
    },
  };
}

test("email validation trims and lowercases", () => {
  assert.equal(validateEmail("  Alice@Example.COM ").normalized, "alice@example.com");
  assert.equal(validateEmail("invalid-email").valid, false);
});

test("NIST passphrase rules: >=10 chars, supports 64+, no arbitrary symbols", () => {
  assert.equal(PASSWORD_MIN_LENGTH, 10);
  assert.ok(PASSWORD_MAX_LENGTH >= 64);

  // Under 10 chars rejected
  assert.equal(validatePassword("short1234").valid, false);
  // 10+ lowercase chars accepted without uppercase/symbols
  assert.equal(validatePassword("quietlinen").valid, true);
  assert.equal(validatePassword("correct horse battery").valid, true);
  // 70-char passphrase supported
  assert.equal(validatePassword("a very memorable quiet cotton shirt passphrase that keeps going cleanly").valid, true);
  // Compromised & repeated rejected
  assert.equal(validatePassword("password123").valid, false);
  assert.equal(validatePassword("password12345678").valid, false);
  assert.equal(validatePassword("aaaaaaaaaa").valid, false);
  assert.equal(validatePassword("mysecretalexisgreat", "alexis@example.com").valid, false);
});

test("registration validation blocks underage, missing terms, mismatch, invalid email", () => {
  const base = {
    email: "member@example.com",
    password: "quiet cotton linen passphrase",
    confirmPassword: "quiet cotton linen passphrase",
    isAdultConfirmed: true,
    acceptedTerms: true,
  };
  assert.equal(validateRegistrationInput(base).valid, true);
  assert.equal(validateRegistrationInput({ ...base, isAdultConfirmed: false }).reason, "underage");
  assert.equal(validateRegistrationInput({ ...base, acceptedTerms: false }).reason, "missing_terms");
  assert.equal(validateRegistrationInput({ ...base, confirmPassword: "different passphrase" }).reason, "password_mismatch");
  assert.equal(validateRegistrationInput({ ...base, email: "bad" }).reason, "invalid_email");
});

test("open redirect prevention on callback paths", () => {
  assert.equal(isSafeRedirectPath("/reset-password"), true);
  assert.equal(isSafeRedirectPath("/"), true);
  assert.equal(isSafeRedirectPath("//evil.com"), false);
  assert.equal(isSafeRedirectPath("/\\evil.com"), false);
  assert.equal(isSafeRedirectPath("https://evil.com"), false);
  assert.equal(getSafeRedirectPath("https://evil.com", "/"), "/");
});

test("required routes map cleanly", () => {
  for (const r of [
    "/login",
    "/register",
    "/verify-email",
    "/forgot-password",
    "/reset-password",
    "/auth/callback",
    "/onboarding",
    "/settings/account",
    "/settings/privacy",
    "/settings/security",
    "/settings/export-data",
    "/delete-account",
    "/privacy-policy",
    "/terms",
    "/cookie-policy",
    "/ai-policy",
    "/contact",
  ]) {
    assert.ok(ROUTE_TO_PAGE[r], `Missing route mapping for ${r}`);
  }
});

test("server auth middleware validates, rejects unauthenticated, enforces verified delete, rate-limits", async () => {
  const middleware = createAuthMiddleware({
    supabaseUrl: "https://example.supabase.co",
    serviceRoleKey: "test-service-key",
    send: async (url, opts) => {
      if (url.endsWith("/auth/v1/user")) {
        if (opts.headers.Authorization === "Bearer valid-verified") {
          return Response.json({ id: "u-1", email_confirmed_at: "2026-12-14T00:00:00Z" });
        }
        if (opts.headers.Authorization === "Bearer valid-unverified") {
          return Response.json({ id: "u-2", email_confirmed_at: null });
        }
        return new Response("Unauthorized", { status: 401 });
      }
      if (url.includes("/auth/v1/admin/users/u-1") && opts.method === "DELETE") {
        return new Response(null, { status: 200 });
      }
      return new Response("Not found", { status: 404 });
    },
  });

  // 1. Server password validation
  const resWeak = makeRes();
  await middleware(makeReq("POST", "/api/auth/validate-password", { password: "short" }), resWeak, () => {});
  assert.equal(resWeak.statusCode, 400);

  const resGood = makeRes();
  await middleware(
    makeReq("POST", "/api/auth/validate-password", { password: "calm quiet linen jacket" }),
    resGood,
    () => {},
  );
  assert.equal(resGood.statusCode, 200);

  // 2. Unauthorized route rejection
  const resUnauth = makeRes();
  await middleware(makeReq("GET", "/api/auth/session"), resUnauth, () => {});
  assert.equal(resUnauth.statusCode, 401);

  // 3. Unverified user blocked from destructive delete
  const resUnverified = makeRes();
  await middleware(
    makeReq("POST", "/api/auth/account/delete", { confirmText: "DELETE" }, { authorization: "Bearer valid-unverified" }),
    resUnverified,
    () => {},
  );
  assert.equal(resUnverified.statusCode, 403);

  // 4. Verified user succeeds on DELETE
  const resDelete = makeRes();
  await middleware(
    makeReq("POST", "/api/auth/account/delete", { confirmText: "DELETE" }, { authorization: "Bearer valid-verified" }),
    resDelete,
    () => {},
  );
  assert.equal(resDelete.statusCode, 200);
  assert.equal(JSON.parse(resDelete.body).deleted, true);

  // 5. Rate limiter enforcement
  const limit = createRateLimiter(2, 60_000);
  assert.equal(limit("ip-a"), true);
  assert.equal(limit("ip-a"), true);
  assert.equal(limit("ip-a"), false);
});
