import { beforeEach, describe, expect, it, vi } from "vitest"
import { USER_ROLES } from "@/lib/user-roles"
import { POST } from "@/app/(dashboard)/api/users/route"
import { PUT } from "@/app/(dashboard)/api/users/[id]/route"

// The users API is the only writer for appuser rows outside the seed script,
// so the contract it enforces is what the settings page has to speak. These
// tests pin that contract: the role codes the UI sends must be the ones the
// API accepts, and a self-edit must never be able to rewrite its own role.

const session = {
  id: "5f0a1b2c-3d4e-4f50-8a7b-6c5d4e3f2a1b",
  name: "Admin User",
  email: "admin@example.com",
  role: "ADMIN",
}

const { state } = vi.hoisted(() => ({
  state: {
    session: {
      id: "5f0a1b2c-3d4e-4f50-8a7b-6c5d4e3f2a1b",
      name: "Admin User",
      email: "admin@example.com",
      role: "ADMIN",
    },
    // Results handed back by successive `db.select(...).limit(1)` calls.
    selectQueue: [] as Array<Array<Record<string, unknown>>>,
    updates: [] as Array<{ set: Record<string, unknown> }>,
    inserts: [] as Array<{ values: Record<string, unknown> }>,
  },
}))

function fakeDb() {
  const chain: Record<string, unknown> = {}
  chain.from = () => chain
  chain.where = () => chain
  chain.limit = () => Promise.resolve(state.selectQueue.shift() ?? [])
  return {
    select: () => chain,
    update: () => ({
      set: (values: Record<string, unknown>) => {
        state.updates.push({ set: values })
        return { where: () => Promise.resolve(undefined) }
      },
    }),
    insert: () => ({
      values: (values: Record<string, unknown>) => {
        state.inserts.push({ values })
        return Promise.resolve(undefined)
      },
    }),
  }
}

vi.mock("@/lib/auth", () => ({
  getSession: async () => state.session,
  getUserSession: async () => state.session,
  hashPassword: async (password: string) => `hashed:${password}`,
}))

vi.mock("@/lib/drizzle", () => ({
  getDb: () => fakeDb(),
}))

function putRequest(body: Record<string, unknown>) {
  return new Request("http://localhost/api/users/1", {
    method: "PUT",
    body: JSON.stringify(body),
  })
}

beforeEach(() => {
  state.session = { ...session }
  state.selectQueue = [[], []]
  state.updates = []
  state.inserts = []
})

describe("POST /api/users", () => {
  it("creates a user when the role is a known role code", async () => {
    const response = await POST(
      new Request("http://localhost/api/users", {
        method: "POST",
        body: JSON.stringify({
          firstName: "Marie",
          lastName: "Durand",
          username: "marie",
          email: "marie@example.com",
          password: "longenough1",
          role: "SALES",
        }),
      }),
    )

    expect(response.status).toBe(200)
    expect(state.inserts).toHaveLength(1)
    expect(state.inserts[0].values).toMatchObject({
      firstName: "Marie",
      lastName: "Durand",
      username: "marie",
      email: "marie@example.com",
      role: "SALES",
      isActive: true,
    })
  })

  it("rejects a role that is not one of the role codes", async () => {
    const response = await POST(
      new Request("http://localhost/api/users", {
        method: "POST",
        body: JSON.stringify({
          firstName: "Marie",
          lastName: "Durand",
          username: "marie",
          email: "marie@example.com",
          password: "longenough1",
          // The numeric ids the settings page used to submit.
          role: "1",
        }),
      }),
    )

    expect(response.status).toBe(400)
    expect(state.inserts).toHaveLength(0)
  })

  it("accepts every role code the UI offers", async () => {
    for (const role of USER_ROLES) {
      state.selectQueue = [[], []]
      state.inserts = []
      const response = await POST(
        new Request("http://localhost/api/users", {
          method: "POST",
          body: JSON.stringify({
            firstName: "Marie",
            lastName: "Durand",
            username: "marie",
            email: "marie@example.com",
            password: "longenough1",
            role,
          }),
        }),
      )
      expect(response.status, `role ${role}`).toBe(200)
    }
  })

  it("rejects a password shorter than the policy", async () => {
    const response = await POST(
      new Request("http://localhost/api/users", {
        method: "POST",
        body: JSON.stringify({
          firstName: "Marie",
          lastName: "Durand",
          username: "marie",
          email: "marie@example.com",
          password: "short",
          role: "SALES",
        }),
      }),
    )

    expect(response.status).toBe(400)
    expect(state.inserts).toHaveLength(0)
  })
})

describe("PUT /api/users/[id]", () => {
  const otherUserId = "9a0a1b2c-3d4e-4f50-8a7b-6c5d4e3f2a1b"

  it("writes the names the form submits", async () => {
    const response = await PUT(putRequest({ firstName: "Marie", lastName: "Durand", username: "marie", email: "marie@example.com", role: "MANAGER" }), {
      params: Promise.resolve({ id: otherUserId }),
    })

    expect(response.status).toBe(200)
    expect(state.updates).toHaveLength(1)
    expect(state.updates[0].set).toMatchObject({
      firstName: "Marie",
      lastName: "Durand",
      username: "marie",
      email: "marie@example.com",
      role: "MANAGER",
    })
  })

  it("rejects a role that is not one of the role codes", async () => {
    const response = await PUT(putRequest({ firstName: "Marie", lastName: "Durand", username: "marie", email: "marie@example.com", role: "2" }), {
      params: Promise.resolve({ id: otherUserId }),
    })

    expect(response.status).toBe(400)
    expect(state.updates).toHaveLength(0)
  })

  it("rejects an update with no first name instead of storing the string 'undefined'", async () => {
    const response = await PUT(putRequest({ name: "Marie Durand", username: "marie", email: "marie@example.com", role: "SALES" }), {
      params: Promise.resolve({ id: otherUserId }),
    })

    expect(response.status).toBe(400)
    expect(state.updates).toHaveLength(0)
  })

  it("lets a user edit their own profile without touching their role", async () => {
    state.session = { ...session, role: "SALES" }

    const response = await PUT(putRequest({ firstName: "Marie", lastName: "Durand", username: "marie", email: "marie@example.com", role: "ADMIN" }), {
      params: Promise.resolve({ id: session.id }),
    })

    expect(response.status).toBe(200)
    expect(state.updates[0].set).toMatchObject({ firstName: "Marie", lastName: "Durand" })
    expect(state.updates[0].set).not.toHaveProperty("role")
  })

  it("refuses to let a non admin edit somebody else", async () => {
    state.session = { ...session, role: "SALES" }

    const response = await PUT(putRequest({ firstName: "Marie", lastName: "Durand", username: "marie", email: "marie@example.com", role: "SALES" }), {
      params: Promise.resolve({ id: otherUserId }),
    })

    expect(response.status).toBe(403)
    expect(state.updates).toHaveLength(0)
  })
})
