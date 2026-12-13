import { LoginForm } from "@/components/auth/login-form"
import { LayoutDashboard } from "lucide-react"
import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"

export default async function LoginPage() {
  const session = await getSession()

  if (session) {
    redirect("/dashboard")
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="w-full max-w-md px-4">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <LayoutDashboard className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-semibold text-foreground">Gestion commerciale</h1>
          <p className="text-sm text-muted-foreground">Connectez-vous à votre espace</p>
        </div>
        <LoginForm />
      </div>
    </div>
  )
}
