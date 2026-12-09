import { zodResolver } from '@hookform/resolvers/zod'
import { ClipboardCheck } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import { signIn } from '@/infrastructure/api/authService'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader } from '@/shared/components/ui/card'
import { Input } from '@/shared/components/ui/input'

const credentialsSchema = z.object({
  identifier: z.string().trim().min(1, 'Enter your username or email.'),
  password: z.string().min(1, 'Enter your password.'),
})

export function LoginPage() {
  const navigate = useNavigate()
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof credentialsSchema>>({
    resolver: zodResolver(credentialsSchema),
  })

  async function submit(credentials: z.infer<typeof credentialsSchema>) {
    try {
      await signIn(credentials)
      void navigate('/', { replace: true })
    } catch (error) {
      setError('root.server', { message: error instanceof Error ? error.message : 'Could not sign in.' })
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-8">
      <Card className="w-full max-w-[380px] [--card-spacing:--spacing(6)]">
        <CardHeader className="gap-1.5 text-center">
          <span className="mx-auto mb-2 grid size-12 place-items-center rounded-lg bg-primary text-primary-foreground">
            <ClipboardCheck className="size-6" aria-hidden="true" />
          </span>
          <h1 id="login-title" className="text-2xl font-semibold tracking-tight">Project management</h1>
          <CardDescription>Sign in or create an account</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            aria-labelledby="login-title"
            className="space-y-4"
            noValidate
            onSubmit={handleSubmit(submit)}
          >
            <div className="space-y-1.5">
              <label htmlFor="login-identifier" className="block font-medium">Username or email</label>
              <Input
                {...register('identifier')}
                id="login-identifier"
                className="h-10"
                type="text"
                autoComplete="username"
                required
                aria-invalid={!!errors.identifier}
                aria-describedby={errors.identifier ? 'login-identifier-error' : undefined}
              />
              {errors.identifier && <p id="login-identifier-error" role="alert" className="text-xs text-bug">{errors.identifier.message}</p>}
            </div>
            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block font-medium">Password</label>
              <Input
                {...register('password')}
                id="login-password"
                className="h-10"
                type="password"
                autoComplete="current-password"
                required
                aria-invalid={!!errors.password}
                aria-describedby={errors.password ? 'login-password-error' : undefined}
              />
              {errors.password && <p id="login-password-error" role="alert" className="text-xs text-bug">{errors.password.message}</p>}
            </div>
            <Button type="submit" className="h-10 w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </Button>
            {errors.root?.server && <p role="alert" className="text-center text-sm text-bug">{errors.root.server.message}</p>}
            <p className="text-center text-sm text-muted-foreground">
              For the demo, enter <code>admin</code> in both fields.
            </p>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
