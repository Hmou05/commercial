"use server"

import { login, logout } from "@/lib/auth"

export async function loginAction(formData: FormData) {
  const username = formData.get("username") as string
  const password = formData.get("password") as string

  if (!username || !password) {
    return { success: false, error: "Username/Email and password are required" }
  }

  return await login(username, password)
}

export async function logoutAction() {
  await logout()
  return { success: true }
}
