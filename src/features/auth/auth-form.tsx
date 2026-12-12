import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { TextField } from '@/components/ui/input'
import { createAccount, signIn } from '@/services/auth-store'

const signInSchema = z.object({
  email: z.email('Enter a valid email address.'),
  password: z.string().min(8, 'Use at least 8 characters.'),
  displayName: z.string(),
})

type AuthInput = z.infer<typeof signInSchema>

export function AuthForm({
  mode,
  onMode,
}: {
  mode: 'sign-in' | 'create'
  onMode: (mode: 'sign-in' | 'create') => void
}) {
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<AuthInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '', displayName: '' },
  })

  return (
    <form
      className="mt-6 flex max-w-md flex-col gap-4"
      noValidate
      onSubmit={handleSubmit(async (values) => {
        setFormError(null)
        setNotice(null)
        if (mode === 'create' && values.displayName.trim().length === 0) {
          setFormError('Enter the name you want on your account.')
          return
        }
        setPending(true)
        const result = mode === 'create'
          ? await createAccount(values.email, values.password, values.displayName.trim())
          : await signIn(values.email, values.password)
        setPending(false)
        if (!result.ok) setFormError(result.message)
        else if (result.notice) setNotice(result.notice)
      })}
    >
      {mode === 'create' ? (
        <TextField
          {...register('displayName')}
          id="display-name"
          label="Name"
          autoComplete="name"
          maxLength={80}
        />
      ) : null}
      <TextField
        {...register('email')}
        id="email"
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
      />
      <TextField
        {...register('password')}
        id="password"
        label="Password"
        type="password"
        autoComplete={mode === 'create' ? 'new-password' : 'current-password'}
        error={errors.password?.message}
      />
      {formError ? <p role="alert" className="text-sm text-danger">{formError}</p> : null}
      {notice ? <p role="status" className="text-sm text-muted">{notice}</p> : null}
      <Button type="submit" disabled={pending} className="self-start">
        {mode === 'create' ? 'Create account' : 'Sign in'}
      </Button>
      {mode === 'sign-in' ? (
        <Link to="/reset-password" className="self-start text-sm font-semibold text-brass">Forgot password?</Link>
      ) : null}
      <button
        type="button"
        className="self-start text-sm font-semibold text-brass"
        onClick={() => {
          onMode(mode === 'sign-in' ? 'create' : 'sign-in')
          setFormError(null)
          setNotice(null)
        }}
      >
        {mode === 'create' ? 'Already have an account? Sign in' : 'Create an account'}
      </button>
      <Link to="/" className="text-sm font-semibold text-brass">Continue listening</Link>
    </form>
  )
}
