// @vitest-environment node
import { test, expect, vi, beforeEach, afterEach } from "vitest";
import { jwtVerify } from "jose";

// auth.ts imports "server-only", which unconditionally throws when required
// outside of Next's server-component build pipeline (e.g. under vitest).
vi.mock("server-only", () => ({}));

const { cookieStore } = vi.hoisted(() => ({
  cookieStore: {
    set: vi.fn(),
    get: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(() => Promise.resolve(cookieStore)),
}));

import { createSession } from "@/lib/auth";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "development-secret-key"
);

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
});

test("sets an httpOnly, lax-samesite auth-token cookie", async () => {
  await createSession("user-1", "user@example.com");

  expect(cookieStore.set).toHaveBeenCalledTimes(1);
  const [name, token, options] = cookieStore.set.mock.calls[0];

  expect(name).toBe("auth-token");
  expect(typeof token).toBe("string");
  expect(options).toMatchObject({
    httpOnly: true,
    secure: false, // NODE_ENV is "test" under vitest, not "production"
    sameSite: "lax",
    path: "/",
  });
  expect(options.expires).toBeInstanceOf(Date);
});

test("signs a JWT that encodes the given userId and email", async () => {
  await createSession("user-42", "person@example.com");

  const [, token] = cookieStore.set.mock.calls[0];
  const { payload } = await jwtVerify(token as string, JWT_SECRET);

  expect(payload.userId).toBe("user-42");
  expect(payload.email).toBe("person@example.com");
  expect(payload.expiresAt).toBeDefined();
});

test("expires the cookie and the signed payload ~7 days from now", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));

  await createSession("user-1", "user@example.com");

  const [, token, options] = cookieStore.set.mock.calls[0];
  expect(options.expires.toISOString()).toBe("2026-01-08T00:00:00.000Z");

  // Verify while the fake clock is still active, otherwise jose's own
  // "exp" check compares against the real (later) system time and rejects
  // a token whose 7-day expiry was computed from the faked date.
  const { payload } = await jwtVerify(token as string, JWT_SECRET);
  expect(new Date(payload.expiresAt as string).toISOString()).toBe(
    "2026-01-08T00:00:00.000Z"
  );
});

test("signs each session independently for different users", async () => {
  await createSession("user-a", "a@example.com");
  const [, tokenA] = cookieStore.set.mock.calls[0];

  cookieStore.set.mockClear();

  await createSession("user-b", "b@example.com");
  const [, tokenB] = cookieStore.set.mock.calls[0];

  expect(tokenA).not.toBe(tokenB);

  const { payload: payloadA } = await jwtVerify(tokenA as string, JWT_SECRET);
  const { payload: payloadB } = await jwtVerify(tokenB as string, JWT_SECRET);
  expect(payloadA.userId).toBe("user-a");
  expect(payloadB.userId).toBe("user-b");
});
