export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 128;

const COMMON_COMPROMISED = new Set([
  "password12",
  "password123",
  "password1234567",
  "password12345678",
  "1234567890",
  "123456789012345",
  "qwertyuiop",
  "letmein123",
  "welcome123",
  "iloveyou12",
  "admin12345",
  "changeme12",
  "styliq1234",
  "passwordpassword",
  "aaaaaaaaaa",
]);

export function validateEmail(raw) {
  const normalized = String(raw || "").trim().toLowerCase();
  if (!normalized) {
    return { valid: false, normalized, error: "Please enter your email address." };
  }
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalized);
  if (!ok) {
    return { valid: false, normalized, error: "Please enter a valid email address." };
  }
  return { valid: true, normalized };
}

export function validatePassword(password, email = "") {
  const pass = typeof password === "string" ? password : "";
  if (pass.length < PASSWORD_MIN_LENGTH) {
    return {
      valid: false,
      strengthLabel: "Too short",
      error: `Use at least ${PASSWORD_MIN_LENGTH} characters (a memorable passphrase works best).`,
    };
  }
  if (pass.length > PASSWORD_MAX_LENGTH) {
    return {
      valid: false,
      strengthLabel: "Weak",
      error: `Password must be ${PASSWORD_MAX_LENGTH} characters or fewer.`,
    };
  }
  const lower = pass.toLowerCase();
  if (COMMON_COMPROMISED.has(lower)) {
    return {
      valid: false,
      strengthLabel: "Weak",
      error: "This passphrase is too common. Choose a less predictable phrase.",
    };
  }
  if (/^(.)\1+$/.test(pass)) {
    return {
      valid: false,
      strengthLabel: "Weak",
      error: "Avoid repeating the same single character.",
    };
  }
  const localPart = String(email || "").trim().toLowerCase().split("@")[0];
  if (localPart && localPart.length >= 4 && lower.includes(localPart)) {
    return {
      valid: false,
      strengthLabel: "Weak",
      error: "Avoid using your email name inside your password.",
    };
  }
  return {
    valid: true,
    strengthLabel: pass.length >= 24 ? "Strong" : "Good",
  };
}

export function validateRegistrationInput(input) {
  const emailCheck = validateEmail(input?.email);
  if (!emailCheck.valid) {
    return { valid: false, reason: "invalid_email", error: emailCheck.error };
  }
  if (input?.isAdultConfirmed !== true) {
    return {
      valid: false,
      reason: "underage",
      error: "STYLIQ is currently available only to adults aged 18 and older. No information was saved.",
    };
  }
  if (input?.acceptedTerms !== true) {
    return {
      valid: false,
      reason: "missing_terms",
      error: "Please accept the Terms of Service to create your account.",
    };
  }
  const passCheck = validatePassword(input?.password, emailCheck.normalized);
  if (!passCheck.valid) {
    return { valid: false, reason: "weak_password", error: passCheck.error };
  }
  if (input?.password !== input?.confirmPassword) {
    return {
      valid: false,
      reason: "password_mismatch",
      error: "Passwords do not match.",
    };
  }
  return { valid: true, email: emailCheck.normalized };
}

export function isSafeRedirectPath(target) {
  if (typeof target !== "string" || !target) return false;
  if (!target.startsWith("/")) return false;
  if (target.startsWith("//") || target.startsWith("/\\")) return false;
  if (target.includes("\\") || target.includes("\r") || target.includes("\n")) return false;
  if (/^\/[a-z]+:/i.test(target)) return false;
  return true;
}

export function getSafeRedirectPath(target, fallback = "/") {
  return isSafeRedirectPath(target) ? target : fallback;
}

export const ROUTE_TO_PAGE = {
  "/": "Home",
  "/login": "Login",
  "/register": "Register",
  "/verify-email": "Verify email",
  "/forgot-password": "Forgot password",
  "/reset-password": "Reset password",
  "/auth/callback": "Auth callback",
  "/onboarding": "Onboarding",
  "/settings/account": "Account settings",
  "/settings/privacy": "Privacy settings",
  "/settings/security": "Security settings",
  "/settings/export-data": "Export data",
  "/delete-account": "Delete account",
  "/privacy-policy": "Privacy policy",
  "/terms": "Terms",
  "/cookie-policy": "Cookie policy",
  "/ai-policy": "AI policy",
  "/contact": "Contact",
};

export const PAGE_TO_ROUTE = Object.fromEntries(
  Object.entries(ROUTE_TO_PAGE).map(([route, page]) => [page, route]),
);

export const PROTECTED_PAGES = new Set([
  "Account settings",
  "Privacy settings",
  "Security settings",
  "Export data",
  "Onboarding",
]);

export function createRateLimiter(limit = 20, windowMs = 60_000) {
  const hits = new Map();
  return function checkLimit(ipKey) {
    const now = Date.now();
    const record = hits.get(ipKey);
    if (!record || now - record.start > windowMs) {
      hits.set(ipKey, { start: now, count: 1 });
      return true;
    }
    if (record.count >= limit) return false;
    record.count += 1;
    return true;
  };
}

/**
 * Lightweight server-side auth & security API middleware for Vite/Node server.
 * Verifies Bearer JWTs against Supabase Auth and never leaks serviceRoleKey or passwords.
 */
export function createAuthMiddleware({ supabaseUrl = "", serviceRoleKey = "", send = fetch } = {}) {
  const limitCheck = createRateLimiter(30, 60_000);

  return async (req, res, next) => {
    const urlPath = (req.url || "").split("?")[0];
    if (!urlPath.startsWith("/api/auth/")) {
      return next();
    }

    const reply = (code, data) => {
      res.writeHead(code, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(JSON.stringify(data));
    };

    const ip = req.socket?.remoteAddress || "local";
    if (!limitCheck(ip)) {
      return reply(429, { error: "Too many requests. Please wait a minute and try again." });
    }

    let body = {};
    if (req.method === "POST") {
      try {
        let raw = "";
        req.setEncoding("utf8");
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 32_768) return reply(413, { error: "Payload too large." });
        }
        body = raw ? JSON.parse(raw) : {};
      } catch {
        return reply(400, { error: "Invalid JSON payload." });
      }
    }

    if (urlPath === "/api/auth/validate-password" && req.method === "POST") {
      const check = validatePassword(body.password, body.email);
      return reply(check.valid ? 200 : 400, {
        valid: check.valid,
        strengthLabel: check.strengthLabel,
        error: check.error || null,
      });
    }

    if (urlPath === "/api/auth/register-validate" && req.method === "POST") {
      const check = validateRegistrationInput(body);
      return reply(check.valid ? 200 : 400, {
        valid: check.valid,
        reason: check.reason || null,
        error: check.error || null,
      });
    }

    // Authenticated server routes require a valid Supabase Bearer token
    const authHeader = req.headers?.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return reply(401, { error: "Authentication required." });
    }
    if (!supabaseUrl || !serviceRoleKey) {
      return reply(503, { error: "Server authentication verification is not configured." });
    }

    let verifiedUser = null;
    try {
      const userRes = await send(`${supabaseUrl.replace(/\/+$/, "")}/auth/v1/user`, {
        headers: {
          Authorization: `Bearer ${token}`,
          apikey: serviceRoleKey,
        },
      });
      if (!userRes.ok) {
        return reply(401, { error: "Session expired or unauthorized." });
      }
      verifiedUser = await userRes.json();
    } catch {
      return reply(502, { error: "Unable to verify session." });
    }

    if (urlPath === "/api/auth/session" && req.method === "GET") {
      return reply(200, {
        authenticated: true,
        userId: verifiedUser.id,
        emailConfirmed: Boolean(verifiedUser.email_confirmed_at),
      });
    }

    if (urlPath === "/api/auth/account/delete" && req.method === "POST") {
      if (!verifiedUser.email_confirmed_at) {
        return reply(403, { error: "Verify your email address before deleting this account." });
      }
      if (body.confirmText !== "DELETE") {
        return reply(400, { error: 'Type "DELETE" to permanently remove your account.' });
      }
      try {
        const delRes = await send(
          `${supabaseUrl.replace(/\/+$/, "")}/auth/v1/admin/users/${verifiedUser.id}`,
          {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${serviceRoleKey}`,
              apikey: serviceRoleKey,
            },
          },
        );
        if (!delRes.ok) {
          return reply(502, { error: "Account deletion could not be completed. Retry shortly." });
        }
        return reply(200, { deleted: true });
      } catch {
        return reply(502, { error: "Account deletion service unavailable." });
      }
    }

    return reply(404, { error: "Unknown auth endpoint." });
  };
}
