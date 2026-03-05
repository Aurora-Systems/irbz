import { LoginForm } from '@/components/auth/login-form'

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-primary p-4">
      <div className="flex w-full max-w-md flex-col items-center gap-8">
        <div className="flex flex-col items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/PHOTO-2026-03-04-19-21-14-UxwwNJhGhS1fZCdVTp9eXZC75Y2kgy.jpg"
            alt="IRBZ Logo"
            className="h-28 w-28 rounded-lg object-contain bg-primary-foreground p-2"
          />
          <h1 className="text-2xl font-bold text-primary-foreground text-balance text-center">
            Interest Research Bureau Zimbabwe
          </h1>
          <p className="text-sm text-primary-foreground/70">
            Consultant Management System
          </p>
        </div>
        <LoginForm />
      </div>
    </main>
  )
}
