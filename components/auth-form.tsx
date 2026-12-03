'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Check, Eye, EyeOff, Sparkles } from 'lucide-react'
import { authClient } from '@/lib/auth-client'

type AuthFormProps = { mode: 'sign-in' | 'sign-up' }

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter()
  const isSignUp = mode === 'sign-up'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isPending, setIsPending] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setIsPending(true)

    try {
      const result = isSignUp
        ? await authClient.signUp.email({ name, email, password })
        : await authClient.signIn.email({ email, password })

      if (result.error) {
        setError('We could not verify those details. Check them and try again.')
        return
      }

      router.push('/')
      router.refresh()
    } catch {
      setError('Something went wrong. Please try again in a moment.')
    } finally {
      setIsPending(false)
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-story" aria-label="About Interview Atelier">
        <Link className="brand brand-light" href="/sign-in" aria-label="Interview Atelier home">
          <span className="brand-mark"><span /></span>
          <span>Interview Atelier</span>
        </Link>
        <div className="auth-story-copy">
          <span className="eyebrow eyebrow-light"><Sparkles size={14} /> A sharper kind of practice</span>
          <h1>Make your next answer your best one.</h1>
          <p>Build recall, find the gaps, and walk into every interview with proof of your progress.</p>
          <div className="story-note"><span className="story-check"><Check size={15} /></span><span>80+ questions across the stack, with a scorecard that remembers your work.</span></div>
        </div>
        <div className="story-footer"><span>Clear thinking, under pressure.</span><span>ISSUE NO. 01</span></div>
      </section>
      <section className="auth-panel">
        <div className="auth-mobile-brand"><Link className="brand" href="/sign-in"><span className="brand-mark"><span /></span><span>Interview Atelier</span></Link></div>
        <div className="auth-form-wrap">
          <span className="eyebrow">YOUR PRACTICE ROOM</span>
          <h2>{isSignUp ? 'Start your scorecard.' : 'Welcome back.'}</h2>
          <p className="auth-intro">{isSignUp ? 'Create an account to keep your practice and progress together.' : 'Pick up where you left off, one good answer at a time.'}</p>
          <form className="auth-form" onSubmit={handleSubmit}>
            {isSignUp && <label className="field-label">Name<input autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" /></label>}
            <label className="field-label">Email address<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
            <label className="field-label">Password<span className="password-field"><input type={showPassword ? 'text' : 'password'} autoComplete={isSignUp ? 'new-password' : 'current-password'} minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /><button className="password-toggle" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button button-primary auth-submit" disabled={isPending} type="submit">{isPending ? 'One moment…' : isSignUp ? 'Create account' : 'Sign in'}<ArrowRight size={16} /></button>
          </form>
          <p className="auth-switch">{isSignUp ? 'Already have an account?' : 'New to Interview Atelier?'} <Link href={isSignUp ? '/sign-in' : '/sign-up'}>{isSignUp ? 'Sign in' : 'Create an account'}</Link></p>
          <p className="auth-privacy">Your answers and scorecard are private to your account.</p>
        </div>
      </section>
    </main>
  )
}
