import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getAuthToken,
  getCurrentUser,
  registerUnauthorizedHandler,
  apiFetch,
  setAuthToken,
} from "../services/api.client.ts";
import { login, logout } from "../services/auth.service.ts";
import { createEnrollmentToken, revokeAgent } from "../services/asset.service.ts";
import { fetchUsers, updateUser, clearUserCache } from "../services/user.service.ts";
import {
  getInitials,
  parseLocalDate,
  resolveAssetStatusKind,
  sanitizeDate,
} from "../utils/assetAdapter.ts";

describe("sanitizeDate", () => {
  it("returns null for blank, placeholder, and non-date OCR strings", () => {
    assert.equal(sanitizeDate(undefined), null);
    assert.equal(sanitizeDate(null), null);
    assert.equal(sanitizeDate(""), null);
    assert.equal(sanitizeDate("   "), null);
    assert.equal(sanitizeDate("yyyy-mm-dd"), null);
    assert.equal(sanitizeDate("1 Year Limited"), null);
  });

  it("normalizes valid dates to YYYY-MM-DD", () => {
    assert.equal(sanitizeDate("2027-06-01"), "2027-06-01");
    assert.equal(sanitizeDate("2027-06-01T15:30:00Z"), "2027-06-01");
    assert.equal(sanitizeDate("Jan 15, 2027"), "2027-01-15");
  });
});

describe("resolveAssetStatusKind", () => {
  it("distinguishes active, maintenance, and stolen", () => {
    assert.equal(resolveAssetStatusKind("Active"), "active");
    assert.equal(resolveAssetStatusKind("Maintenance"), "maintenance");
    assert.equal(resolveAssetStatusKind("Stolen"), "stolen");
    assert.equal(resolveAssetStatusKind("maintenance"), "maintenance");
  });
});

describe("parseLocalDate & getInitials", () => {
  it("parses YYYY-MM-DD as local midnight without shifting day", () => {
    const parsed = parseLocalDate("2027-06-01");
    assert.ok(parsed);
    assert.equal(parsed.getFullYear(), 2027);
    assert.equal(parsed.getMonth(), 5);
    assert.equal(parsed.getDate(), 1);
    assert.equal(parseLocalDate("yyyy-mm-dd"), null);
  });

  it("extracts initials for single and multi-word names", () => {
    assert.equal(getInitials("Jordan Taylor"), "JT");
    assert.equal(getInitials("Administrator"), "AD");
    assert.equal(getInitials(""), "?");
  });
});

describe("auth + session + cache integration", () => {
  it("stores user profile on login and clears token, user, and user cache on logout", async () => {
    clearUserCache();
    let userFetchCount = 0;

    globalThis.fetch = async (url) => {
      const target = String(url);
      if (target.includes("/auth/login")) {
        return new Response(
          JSON.stringify({
            token: "jwt-123",
            user: {
              userId: 1,
              username: "admin_01",
              fullName: "Administrator",
              role: "Administrator",
              email: "admin@intelliguard.com",
              department: "IT",
            },
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      if (target.includes("/users")) {
        userFetchCount++;
        return new Response(
          JSON.stringify([{ userId: 1, fullName: "Administrator", role: "Administrator" }]),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      throw new Error(`Unexpected fetch: ${target}`);
    };

    await login("admin_01", "Admin123!");
    assert.equal(getAuthToken(), "jwt-123");
    assert.equal(getCurrentUser()?.role, "Administrator");

    await fetchUsers();
    assert.equal(userFetchCount, 1);

    await logout();
    assert.equal(getAuthToken(), null);
    assert.equal(getCurrentUser(), null);

    await login("admin_01", "Admin123!");
    await fetchUsers();
    assert.equal(userFetchCount, 2);

    await logout();
  });

  it("clears auth state and invokes unauthorized handler on 401", async () => {
    setAuthToken("expired-jwt");
    let unauthorizedCalled = 0;
    registerUnauthorizedHandler(() => {
      unauthorizedCalled++;
    });

    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: "Unauthorized" }), {
        status: 401,
        headers: { "content-type": "application/json" },
      });

    await assert.rejects(() => apiFetch("/assets"), { status: 401 });
    assert.equal(getAuthToken(), null);
    assert.equal(unauthorizedCalled, 1);
  });

  it("preserves cleared optional fields as null on updateUser", async () => {
    setAuthToken("valid-jwt");
    let sentBody = null;

    globalThis.fetch = async (_url, init) => {
      sentBody = JSON.parse(String(init?.body));
      return new Response(
        JSON.stringify({ userId: 2, fullName: "John Doe", email: null, department: null }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    };

    await updateUser(2, {
      fullName: "John Doe",
      email: "",
      role: "Staff",
      department: "",
      location: "",
    });

    assert.ok(sentBody);
    assert.equal("email" in sentBody, true);
    assert.equal(sentBody.email, null);
    assert.equal("department" in sentBody, true);
    assert.equal(sentBody.department, null);
    assert.equal("location" in sentBody, true);
    assert.equal(sentBody.location, null);

    setAuthToken(null);
  });

  it("createEnrollmentToken and revokeAgent call expected agent endpoints", async () => {
    setAuthToken("admin-jwt");
    const calls = [];

    globalThis.fetch = async (url, init) => {
      calls.push({ url: String(url), method: init?.method, body: init?.body });
      if (String(url).includes("/agents/enrollment-tokens")) {
        return new Response(
          JSON.stringify({
            id: 5,
            token: "ig_enr_abc",
            expiresAt: "2026-12-05T00:00:00Z",
            maxUses: 1,
            allowReenroll: false,
          }),
          { status: 201, headers: { "content-type": "application/json" } }
        );
      }
      if (String(url).includes("/agents/7/revoke")) {
        return new Response(
          JSON.stringify({ agentId: 7, isRevoked: true }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      throw new Error(`Unexpected fetch: ${url}`);
    };

    const tokenRes = await createEnrollmentToken(60, 1, false);
    assert.equal(tokenRes.token, "ig_enr_abc");

    await revokeAgent(7);
    assert.equal(calls.length, 2);
    assert.equal(calls[0].method, "POST");
    assert.equal(calls[1].method, "POST");

    setAuthToken(null);
  });
});
