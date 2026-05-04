'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()

  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState<string | null>(null)

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }

    // Middleware handles role-based redirect automatically
    router.refresh()
  }

  return (
    <main className="login-root">
      {/* Hairline decorative rule — top of page */}
      <div className="login-topbar" />

      <div className="login-wrapper">

        {/* Wordmark */}
        <header className="login-header">
          <span className="login-wordmark-pre">atelier</