'use client'

// Force dynamic rendering - this page requires authentication
export const dynamic = 'force-dynamic'

import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { apiPost } from '@/utils/api'
import DailyMacroStats from '@/components/DailyMacroStats'

export default function DietPage() {
    const supabase = createClient()
    const router = useRouter()
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [aiAdvice, setAiAdvice] = useState<string | null>(null)
    const [mealText, setMealText] = useState('')
    const [timing, setTiming] = useState('pre-workout')
    const [hours, setHours] = useState('1')

    const handleSaveMeal = async () => {
        setLoading(true)
        setError(null)
        setAiAdvice(null)

        try {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) {
                setError('Please log in to continue')
                setLoading(false)
                return
            }

            if (!mealText.trim()) {
                setError('Please describe your meal')
                setLoading(false)
                return
            }

            // Call backend API for AI analysis
            const response = await apiPost(
                '/api/diet/log',
                {
                    log_text: mealText,
                    context_detected: timing
                },
                session.access_token
            )

            if (response.success) {
                setAiAdvice(response.ai_advice || 'Meal logged successfully!')

                // Trigger update event for dashboard components
                window.dispatchEvent(new Event('diet-updated'))

                // Clear the form
                setMealText('')
            } else {
                setError(response.error || 'Failed to log meal')
            }
        } catch (err) {
            setError('An unexpected error occurred')
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="max-w-2xl">
            <h1 className="text-3xl font-bold mb-6">Log Diet</h1>

            <div className="mb-6">
                <DailyMacroStats />
            </div>

            {error && (
                <div className="mb-4 p-3 rounded-md bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm">
                    {error}
                </div>
            )}

            {aiAdvice && (
                <div className="mb-4 p-4 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20">
                    <p className="font-medium text-blue-900 dark:text-blue-100 mb-2">AI Nutrition Analysis:</p>
                    <p className="text-sm text-blue-800 dark:text-blue-200 whitespace-pre-line">{aiAdvice}</p>
                </div>
            )}

            <div className="rounded-xl border border-gray-200 p-6 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 space-y-6">
                <div>
                    <label className="block text-sm font-medium mb-2">What did you eat?</label>
                    <textarea
                        rows={4}
                        className="w-full rounded-md border p-3 text-sm dark:bg-black dark:border-zinc-700"
                        placeholder="e.g. 3 eggs, 2 toast, and a glass of milk"
                        value={mealText}
                        onChange={(e) => setMealText(e.target.value)}
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium mb-2">Timing</label>
                        <select
                            className="w-full rounded-md border p-2 text-sm dark:bg-black dark:border-zinc-700"
                            value={timing}
                            onChange={(e) => setTiming(e.target.value)}
                        >
                            <option value="breakfast">Breakfast</option>
                            <option value="lunch">Lunch</option>
                            <option value="dinner">Dinner</option>
                            <option value="snack">Snack</option>
                            <option value="pre-workout">Pre-Workout</option>
                            <option value="post-workout">Post-Workout</option>
                        </select>
                    </div>
                    {(timing === 'pre-workout' || timing === 'post-workout') && (
                        <div>
                            <label className="block text-sm font-medium mb-2">How many hours {timing === 'pre-workout' ? 'before' : 'after'}?</label>
                            <input
                                type="number"
                                className="w-full rounded-md border p-2 text-sm dark:bg-black dark:border-zinc-700"
                                value={hours}
                                onChange={(e) => setHours(e.target.value)}
                            />
                        </div>
                    )}
                </div>

                <button
                    onClick={handleSaveMeal}
                    disabled={loading}
                    className="w-full rounded-md bg-black py-3 font-bold text-white hover:bg-zinc-800 dark:bg-white dark:text-black disabled:opacity-50"
                >
                    {loading ? <Loader2 className="animate-spin mx-auto" /> : "Log Meal & Get AI Analysis"}
                </button>

                {aiAdvice && (
                    <div className="flex gap-3 mt-4">
                        <button
                            onClick={() => {
                                setMealText('')
                                setAiAdvice(null)
                                setError(null)
                            }}
                            className="flex-1 rounded-md bg-gray-200 dark:bg-zinc-800 py-2 font-medium text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-zinc-700"
                        >
                            Log Another Meal
                        </button>
                        <button
                            onClick={() => router.push('/dashboard')}
                            className="flex-1 rounded-md bg-black dark:bg-white py-2 font-medium text-white dark:text-black hover:bg-zinc-800 dark:hover:bg-gray-100"
                        >
                            Back to Dashboard
                        </button>
                    </div>
                )}
            </div>
        </div>
    )
}
