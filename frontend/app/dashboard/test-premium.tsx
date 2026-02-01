'use client'
import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Zap, RefreshCw } from 'lucide-react'

export default function TestPremiumButton() {
    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState('')
    const supabase = createClient()

    const syncProfile = async () => {
        setLoading(true)
        setMessage('')

        try {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) {
                setMessage('❌ Not logged in')
                setLoading(false)
                return
            }

            const response = await fetch('http://localhost:5000/api/profile/sync', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${session.access_token}`,
                    'Content-Type': 'application/json'
                }
            })

            const result = await response.json()

            if (result.success) {
                setMessage('✅ Profile synced! Refreshing...')
                setTimeout(() => {
                    window.location.reload()
                }, 1500)
            } else {
                setMessage(`❌ Error: ${result.error}`)
            }
        } catch (error) {
            setMessage(`❌ Error: ${error}`)
        } finally {
            setLoading(false)
        }
    }

    const activatePremium = async () => {
        setLoading(true)
        setMessage('')

        try {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) {
                setMessage('❌ Not logged in')
                setLoading(false)
                return
            }

            const response = await fetch('http://localhost:5000/api/payment/test-activate-premium', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${session.access_token}`,
                    'Content-Type': 'application/json'
                }
            })

            const result = await response.json()

            if (result.success) {
                setMessage('✅ Premium activated! Refreshing in 2 seconds...')
                setTimeout(() => {
                    window.location.reload()
                }, 2000)
            } else {
                setMessage(`❌ Error: ${result.error}`)
            }
        } catch (error) {
            setMessage(`❌ Error: ${error}`)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="fixed bottom-4 right-4 bg-white dark:bg-zinc-900 p-4 rounded-lg shadow-xl border border-gray-200 dark:border-zinc-800 space-y-2">
            <button
                onClick={syncProfile}
                disabled={loading}
                className="flex items-center gap-2 w-full px-4 py-2 bg-blue-600 text-white rounded-md font-medium hover:bg-blue-700 disabled:opacity-50 text-sm"
            >
                <RefreshCw className="h-4 w-4" />
                {loading ? 'Syncing...' : 'Sync Profile'}
            </button>

            <button
                onClick={activatePremium}
                disabled={loading}
                className="flex items-center gap-2 w-full px-4 py-2 bg-purple-600 text-white rounded-md font-medium hover:bg-purple-700 disabled:opacity-50 text-sm"
            >
                <Zap className="h-4 w-4" />
                {loading ? 'Activating...' : 'Activate Premium'}
            </button>

            {message && (
                <p className="mt-2 text-sm text-center">{message}</p>
            )}
            <p className="text-xs text-gray-500 text-center">
                Test tools - remove in production
            </p>
        </div>
    )
}
