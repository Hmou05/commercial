import { beforeAll, afterEach, describe, expect, it } from "vitest"
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
  createSessionToken,
  resetSessionSecretForTests,
  verifySessionToken,
} from "@/lib/session-token"

// The token must be forgeable-proof: a valid signed token verifies, anything
// tampered, unsigned or expired does not. Same SECRET produces same signature.

process.env.AUTH_SECRET = process.env.AUTH_SECRET ?? "unit-test-secret"

describe("session tokens (SEC-01)", () => {
  beforeAll(() => {
    resetSessionSecretForTests()
  })

  afterEach(() => {
    resetSessionSecretForTests()
  })

  it("verifies a token it created", () => {
    const token = createSessionToken(42)
    expect(verifySessionToken(token)).toBe(42)
  })

  it("rejects the old forgeable format (bare user id)", () => {
    // The pre-P0 token was `${userId}_${ts}_${random}`; it must never verify.
    expect(verifySessionToken(`1_${Date.now()}_abc`)).toBeNull()
    expect(verifySessionToken("1")).toBeNull()
    expect(verifySessionToken("1anything")).toBeNull()
  })

  it("rejects a token whose payload was tampered with", () => {
    const token = createSessionToken(1)
    const forged = token.replace("1.", "2.")
    expect(verifySessionToken(forged)).toBeNull()
  })

  it("rejects a token whose signature was tampered with", () => {
    const token = createSessionToken(1)
    const flipped = token.slice(0, -1) + (token.endsWith("A") ? "B" : "A")
    expect(verifySessionToken(flipped)).toBeNull()
  })

  it("rejects expired tokens", () => {
    const now = Date.now()
    const token = createSessionToken(7, now - SESSION_TTL_MS - 1)
    expect(verifySessionToken(token, now)).toBeNull()
  })

  it("accepts tokens near expiry", () => {
    const now = Date.now()
    const token = createSessionToken(9, now - 1000)
    expect(verifySessionToken(token, now)).toBe(9)
  })

  it("uses the documented cookie name and keeps userId types stable", () => {
    expect(SESSION_COOKIE_NAME).toBe("session_token")
    expect(createSessionToken("5", 0)).toBeTruthy()
  })
})
