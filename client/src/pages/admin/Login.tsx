import * as React from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { AlertCircle, Eye, EyeOff, Lock, LogIn, Mail } from 'lucide-react'
import { Field } from '@/components/shared/field'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useLogin } from '@/hooks/queries'
import { useSeo } from '@/lib/seo'
import { errorMessage } from '@/lib/api/errors'
import { loginSchema, type LoginValues } from '@/lib/validation'

export default function Login() {
  useSeo({ title: 'Masuk Admin', noindex: true })
  const navigate = useNavigate()
  const [params] = useSearchParams()
  // Kembali ke halaman admin yang dituju sebelum diminta login
  const next = params.get('next')
  const target = next && next.startsWith('/admin/') && !next.startsWith('/admin/login') ? next : '/admin/dashboard'
  const login = useLogin()
  const [showPassword, setShowPassword] = React.useState(false)
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  })
  const errors = form.formState.errors

  const onSubmit = (values: LoginValues) =>
    login.mutate(values, {
      onSuccess: (session) => {
        toast.success(`Selamat datang, ${session.name}`)
        navigate(target, { replace: true })
      },
      onError: () => form.setFocus('password'),
    })

  return (
    <Card className="animate-fade-up shadow-card-hover">
      <CardHeader className="items-center text-center">
        <span className="mb-2 flex size-12 items-center justify-center rounded-full bg-primary-fixed text-primary">
          <Lock className="size-5" aria-hidden="true" />
        </span>
        <h1 className="font-display text-headline-md">Masuk Admin</h1>
        <CardDescription>Kelola produk, pesanan, dan laporan toko.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
          {login.isError && (
            <div role="alert" className="flex gap-2 rounded-xl border border-error/30 bg-error-container px-4 py-3 text-body-sm text-error">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {errorMessage(login.error)}
            </div>
          )}
          <Field id="email" label="Email" required error={errors.email?.message}>
            <Input {...form.register('email')} type="email" inputMode="email" autoComplete="username" icon={<Mail aria-hidden="true" />} placeholder="admin@syamflorist.id" />
          </Field>
          <Field id="password" label="Password" required error={errors.password?.message}>
            {(p) => (
              <div className="relative">
                <Input
                  {...p}
                  {...form.register('password')}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  icon={<Lock aria-hidden="true" />}
                  className="pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-on-surface-variant hover:text-primary"
                >
                  {showPassword ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
                </button>
              </div>
            )}
          </Field>
          <Button type="submit" size="lg" loading={login.isPending} className="w-full">
            <LogIn aria-hidden="true" />
            Masuk
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
