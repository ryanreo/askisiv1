'use client'
import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { Mail, Lock, Loader2, User } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [username, setUsername] = useState('')
  const [isSignUp, setIsSignUp] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const router = useRouter()
  const supabase = createClient()

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage(null)

    if (isSignUp) {
      // Validate required fields
      if (!firstName || !lastName || !username) {
        setMessage('Please fill in all fields')
        setLoading(false)
        return
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${location.origin}/auth/callback`,
          data: {
            first_name: firstName,
            last_name: lastName,
            username: username
          }
        },
      })

      if (error) {
        setMessage(error.message)
      } else if (data.user) {
        // Update profile with additional info
        const { error: profileError } = await supabase.from('profiles').update({
          first_name: firstName,
          last_name: lastName,
          username: username,
          email: email
        }).eq('id', data.user.id)

        if (profileError) {
          console.error('Profile update error:', profileError)
        }

        setMessage('Check your email for the confirmation link!')
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      if (error) setMessage(error.message)
      else router.push('/dashboard')
    }
    setLoading(false)
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white px-4 text-black dark:bg-black dark:text-white">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold tracking-tight">askisi</h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            {isSignUp ? 'Create your account' : 'Sign in to continue'}
          </p>
        </div>

        <form onSubmit={handleAuth} className="mt-8 space-y-6">
          <div className="space-y-4 rounded-md shadow-sm">
            {isSignUp && (
              <>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    required
                    className="block w-full rounded-md border border-gray-300 py-3 pl-10 text-gray-900 placeholder-gray-500 focus:border-black focus:outline-none focus:ring-black dark:border-gray-700 dark:bg-zinc-900 dark:text-white dark:focus:ring-white"
                    placeholder="First Name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                </div>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    required
                    className="block w-full rounded-md border border-gray-300 py-3 pl-10 text-gray-900 placeholder-gray-500 focus:border-black focus:outline-none focus:ring-black dark:border-gray-700 dark:bg-zinc-900 dark:text-white dark:focus:ring-white"
                    placeholder="Last Name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                </div>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    required
                    className="block w-full rounded-md border border-gray-300 py-3 pl-10 text-gray-900 placeholder-gray-500 focus:border-black focus:outline-none focus:ring-black dark:border-gray-700 dark:bg-zinc-900 dark:text-white dark:focus:ring-white"
                    placeholder="Username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>
              </>
            )}
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <input
                type="email"
                required
                className="block w-full rounded-md border border-gray-300 py-3 pl-10 text-gray-900 placeholder-gray-500 focus:border-black focus:outline-none focus:ring-black dark:border-gray-700 dark:bg-zinc-900 dark:text-white dark:focus:ring-white"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <input
                type="password"
                required
                className="block w-full rounded-md border border-gray-300 py-3 pl-10 text-gray-900 placeholder-gray-500 focus:border-black focus:outline-none focus:ring-black dark:border-gray-700 dark:bg-zinc-900 dark:text-white dark:focus:ring-white"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          {message && (
            <div className="text-center text-sm font-medium text-red-500 dark:text-red-400">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="group relative flex w-full justify-center rounded-md bg-black py-3 text-sm font-semibold text-white hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-2 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
          >
            {loading ? <Loader2 className="animate-spin" /> : isSignUp ? 'Sign Up' : 'Sign In'}
          </button>
        </form>

        <div className="text-center text-sm">
          {isSignUp && (
            <p className="mb-4 text-xs text-gray-500">
              By signing up, you agree to our Terms and Conditions.
            </p>
          )}
          <button
            onClick={() => {
              setIsSignUp(!isSignUp)
              setMessage(null)
            }}
            className="font-medium text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-white"
          >
            {isSignUp
              ? "Already have a profile? Click here"
              : "Don't have an account? Sign Up"}
          </button>
        </div>
      </div>
    </div>
  )
}
