'use client'

import { useActionState, useState } from 'react'
import { login } from '@/app/(auth)/login/actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { LogIn, Loader2 } from 'lucide-react'

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(
    async (_prev: { error: string | null }, formData: FormData) => {
      const result = await login(formData)
      return result ?? { error: null }
    },
    { error: null }
  )
  const [loading, setLoading] = useState(false)

  return (
    <Card className="w-full border-0 shadow-2xl">
      <form action={formAction}>
        <CardContent className="flex flex-col gap-4 pt-6">
          {state.error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive" role="alert">
              {state.error}
            </div>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="email" className="text-foreground">Work Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="you@irbz.co.zw"
              required
              autoComplete="email"
              className="bg-background"
            />
          </div>
          <div className="flex flex-col gap-2 mb-2">
            <Label htmlFor="password" className="text-foreground">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="Enter your password"
              required
              autoComplete="current-password"
              className="bg-background"
            />
          </div>
        </CardContent>
        <CardFooter>
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <LogIn className="mr-2 h-4 w-4" />
            )}
            Sign In
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
