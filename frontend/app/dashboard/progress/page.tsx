'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import { ChevronLeft, ChevronRight, Calendar, Dumbbell, Utensils, Loader2, Brain, Zap, Lock } from 'lucide-react'
import { apiPost } from '@/utils/api'
import PremiumModal from '../PremiumModal'

interface DietLog {
    id: string
    log_text: string
    created_at: string
    total_calories?: number
    total_protein?: number
    total_carbs?: number
    total_fats?: number
}

interface WorkoutLog {
    id: string
    log_text: string
    created_at: string
    total_volume_kg?: number
    intensity_rating?: string
}

export default function ProgressPage() {
    const supabase = createClient()
    const [currentDate, setCurrentDate] = useState(new Date())
    const [selectedDate, setSelectedDate] = useState(new Date())
    const [dietLogs, setDietLogs] = useState<DietLog[]>([])
    const [workoutLogs, setWorkoutLogs] = useState<WorkoutLog[]>([])
    const [loading, setLoading] = useState(true)
    const [aiInsights, setAiInsights] = useState<string | null>(null)
    const [loadingInsights, setLoadingInsights] = useState(false)
    const [isPremium, setIsPremium] = useState(false)
    const [showPremiumModal, setShowPremiumModal] = useState(false)

    useEffect(() => {
        checkPremiumStatus()
    }, [])

    useEffect(() => {
        loadLogsForDate(selectedDate)
    }, [selectedDate])

    const checkPremiumStatus = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return

            const { data: profile } = await supabase
                .from('profiles')
                .select('is_premium')
                .eq('id', user.id)
                .single()

            setIsPremium(profile?.is_premium || false)
        } catch (error) {
            console.error('Error checking premium status:', error)
        }
    }

    const loadLogsForDate = async (date: Date) => {
        setLoading(true)
        setAiInsights(null)
        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return

            const startOfDay = new Date(date)
            startOfDay.setHours(0, 0, 0, 0)
            const endOfDay = new Date(date)
            endOfDay.setHours(23, 59, 59, 999)

            // Load diet logs
            const { data: dietData } = await supabase
                .from('diet_logs')
                .select('*')
                .eq('user_id', user.id)
                .gte('created_at', startOfDay.toISOString())
                .lte('created_at', endOfDay.toISOString())
                .order('created_at', { ascending: false })

            // Load workout logs
            const { data: workoutData } = await supabase
                .from('workout_logs')
                .select('*')
                .eq('user_id', user.id)
                .gte('created_at', startOfDay.toISOString())
                .lte('created_at', endOfDay.toISOString())
                .order('created_at', { ascending: false })

            setDietLogs(dietData || [])
            setWorkoutLogs(workoutData || [])
        } catch (error) {
            console.error('Error loading logs:', error)
        } finally {
            setLoading(false)
        }
    }

    const generateAIInsights = async () => {
        setLoadingInsights(true)
        try {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) {
                setAiInsights('Please log in to generate AI insights.')
                setLoadingInsights(false)
                return
            }

            // Check if user can generate insights
            const { data: profile, error: profileError } = await supabase
                .from('profiles')
                .select('is_premium, ai_insights_today, updated_at')
                .eq('id', session.user.id)
                .single()

            console.log('Profile fetch result:', { profile, profileError, userId: session.user.id })

            if (profileError || !profile) {
                console.error('Profile load error:', profileError)
                setAiInsights(`Unable to load profile: ${profileError?.message || 'Profile not found'}. Please try syncing your profile first.`)
                setLoadingInsights(false)
                return
            }

            // Check if we need to reset daily counter (if last update was yesterday or earlier)
            const lastUpdate = profile.updated_at ? new Date(profile.updated_at) : null
            const now = new Date()
            const shouldReset = lastUpdate && (now.getTime() - new Date(lastUpdate).getTime() > 24 * 60 * 60 * 1000)

            let insightsUsedToday = profile.ai_insights_today || 0

            if (shouldReset) {
                insightsUsedToday = 0
                // Reset the counter in database
                await supabase
                    .from('profiles')
                    .update({ ai_insights_today: 0, updated_at: now.toISOString() })
                    .eq('id', session.user.id)
            }

            // Check limits: Premium = unlimited, Free = 1 per day
            if (!profile.is_premium && insightsUsedToday >= 1) {
                setShowPremiumModal(true)
                setLoadingInsights(false)
                return
            }

            const progressData = {
                date: selectedDate.toISOString(),
                diet_logs: dietLogs.map(d => ({
                    meal: d.log_text,
                    calories: d.total_calories,
                    protein: d.total_protein,
                    carbs: d.total_carbs,
                    fats: d.total_fats
                })),
                workout_logs: workoutLogs.map(w => ({
                    workout: w.log_text,
                    volume: w.total_volume_kg,
                    intensity: w.intensity_rating
                }))
            }

            const response = await apiPost(
                '/api/ai/advice',
                {
                    user_query: `Analyze my progress for ${selectedDate.toDateString()}`,
                    user_context: progressData
                },
                session.access_token
            )

            if (response.success && (response.ai_advice || response.advice)) {
                setAiInsights(response.ai_advice || response.advice || '')

                // Increment insights counter for free users
                if (!profile.is_premium) {
                    await supabase
                        .from('profiles')
                        .update({
                            ai_insights_today: insightsUsedToday + 1,
                            updated_at: now.toISOString()
                        })
                        .eq('id', session.user.id)

                    setIsPremium(false) // Keep state updated
                }
            } else {
                setAiInsights('Unable to generate insights. Please try again.')
            }
        } catch (error) {
            console.error('Error generating insights:', error)
            setAiInsights('Error generating insights. Please try again.')
        } finally {
            setLoadingInsights(false)
        }
    }

    const getDaysInMonth = (date: Date) => {
        const year = date.getFullYear()
        const month = date.getMonth()
        const firstDay = new Date(year, month, 1)
        const lastDay = new Date(year, month + 1, 0)
        const daysInMonth = lastDay.getDate()
        const startingDayOfWeek = firstDay.getDay()

        const days = []
        for (let i = 0; i < startingDayOfWeek; i++) {
            days.push(null)
        }
        for (let day = 1; day <= daysInMonth; day++) {
            days.push(new Date(year, month, day))
        }
        return days
    }

    const changeMonth = (delta: number) => {
        const newDate = new Date(currentDate)
        newDate.setMonth(newDate.getMonth() + delta)
        setCurrentDate(newDate)
    }

    const isToday = (date: Date | null) => {
        if (!date) return false
        const today = new Date()
        return date.toDateString() === today.toDateString()
    }

    const isSelected = (date: Date | null) => {
        if (!date) return false
        return date.toDateString() === selectedDate.toDateString()
    }

    const formatTime = (dateString: string) => {
        return new Date(dateString).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        })
    }

    const days = getDaysInMonth(currentDate)
    const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    const hasActivity = dietLogs.length > 0 || workoutLogs.length > 0

    return (
        <div className="max-w-6xl mx-auto">
            <PremiumModal isOpen={showPremiumModal} onClose={() => setShowPremiumModal(false)} />

            <h1 className="text-3xl font-bold mb-6">Progress</h1>

            {/* Calendar */}
            <div className="rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 p-6 mb-6">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-semibold flex items-center gap-2">
                        <Calendar className="h-5 w-5" />
                        {monthName}
                    </h2>
                    <div className="flex gap-2">
                        <button
                            onClick={() => changeMonth(-1)}
                            className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-zinc-800"
                        >
                            <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                            onClick={() => setCurrentDate(new Date())}
                            className="px-3 py-2 text-sm rounded-md hover:bg-gray-100 dark:hover:bg-zinc-800"
                        >
                            Today
                        </button>
                        <button
                            onClick={() => changeMonth(1)}
                            className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-zinc-800"
                        >
                            <ChevronRight className="h-5 w-5" />
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-7 gap-2">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                        <div key={day} className="text-center text-sm font-medium text-gray-500 py-2">
                            {day}
                        </div>
                    ))}
                    {days.map((date, index) => (
                        <button
                            key={index}
                            onClick={() => date && setSelectedDate(date)}
                            disabled={!date}
                            className={`aspect-square rounded-lg text-sm font-medium transition-colors ${!date
                                ? 'invisible'
                                : isSelected(date)
                                    ? 'bg-black text-white dark:bg-white dark:text-black'
                                    : isToday(date)
                                        ? 'bg-gray-200 dark:bg-zinc-700'
                                        : 'hover:bg-gray-100 dark:hover:bg-zinc-800'
                                }`}
                        >
                            {date?.getDate()}
                        </button>
                    ))}
                </div>
            </div>

            {/* Selected Day Activity */}
            <div>
                <h2 className="text-xl font-semibold mb-4">
                    Activity for {selectedDate.toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                    })}
                </h2>

                {loading ? (
                    <div className="flex justify-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                    </div>
                ) : (
                    <div className="space-y-4">
                        {/* AI Insights */}
                        {hasActivity && (
                            <div className="rounded-xl border border-gray-200 dark:border-zinc-800 bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-2">
                                        <Brain className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                                        <h3 className="font-semibold">AI Insights</h3>
                                        {!isPremium && (
                                            <span className="px-2 py-0.5 bg-yellow-400 text-black text-xs font-bold rounded">
                                                PREMIUM
                                            </span>
                                        )}
                                    </div>
                                    {!aiInsights && (
                                        <button
                                            onClick={generateAIInsights}
                                            disabled={loadingInsights}
                                            className="px-4 py-2 bg-black dark:bg-white text-white dark:text-black rounded-md text-sm font-medium hover:bg-zinc-800 dark:hover:bg-gray-200 disabled:opacity-50"
                                        >
                                            {loadingInsights ? (
                                                <span className="flex items-center gap-2">
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                    Analyzing...
                                                </span>
                                            ) : (
                                                <>Get AI Insight {!isPremium && '(1 free/day)'}</>
                                            )}
                                        </button>
                                    )}
                                </div>

                                {aiInsights ? (
                                    <div className="bg-white/50 dark:bg-black/20 rounded-lg p-4">
                                        <p className="text-sm whitespace-pre-line">{aiInsights}</p>
                                        {!isPremium && (
                                            <p className="text-xs text-gray-500 mt-3 text-center">
                                                You've used your free daily insight. <button onClick={() => setShowPremiumModal(true)} className="text-purple-600 underline">Upgrade to Premium</button> for unlimited insights!
                                            </p>
                                        )}
                                    </div>
                                ) : (
                                    <div className="text-center py-6">
                                        <p className="text-gray-600 dark:text-gray-400 text-sm">
                                            {isPremium
                                                ? 'Click "Get AI Insight" to analyze your progress'
                                                : 'Get 1 free AI insight per day! Premium users get unlimited insights.'
                                            }
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Diet Logs */}
                        {dietLogs.length > 0 && (
                            <div className="rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 p-6">
                                <div className="flex items-center gap-2 mb-4">
                                    <Utensils className="h-5 w-5" />
                                    <h3 className="font-semibold">Diet ({dietLogs.length})</h3>
                                </div>
                                <div className="space-y-3">
                                    {dietLogs.map(log => (
                                        <div key={log.id} className="p-3 rounded-lg bg-gray-50 dark:bg-zinc-800/50">
                                            <div className="flex justify-between items-start mb-2">
                                                <p className="text-sm">{log.log_text}</p>
                                                <span className="text-xs text-gray-500">{formatTime(log.created_at)}</span>
                                            </div>
                                            {(log.total_calories || log.total_protein || log.total_carbs || log.total_fats) && (
                                                <div className="flex gap-4 text-xs text-gray-600 dark:text-gray-400">
                                                    {log.total_calories && <span>🔥 {log.total_calories} cal</span>}
                                                    {log.total_protein && <span>🥩 {log.total_protein}g protein</span>}
                                                    {log.total_carbs && <span>🍞 {log.total_carbs}g carbs</span>}
                                                    {log.total_fats && <span>🧈 {log.total_fats}g fats</span>}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Workout Logs */}
                        {workoutLogs.length > 0 && (
                            <div className="rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 p-6">
                                <div className="flex items-center gap-2 mb-4">
                                    <Dumbbell className="h-5 w-5" />
                                    <h3 className="font-semibold">Workouts ({workoutLogs.length})</h3>
                                </div>
                                <div className="space-y-3">
                                    {workoutLogs.map(log => (
                                        <div key={log.id} className="p-3 rounded-lg bg-gray-50 dark:bg-zinc-800/50">
                                            <div className="flex justify-between items-start mb-2">
                                                <p className="text-sm">{log.log_text}</p>
                                                <span className="text-xs text-gray-500">{formatTime(log.created_at)}</span>
                                            </div>
                                            <div className="flex gap-4 text-xs text-gray-600 dark:text-gray-400">
                                                {log.total_volume_kg && <span>💪 {log.total_volume_kg}kg volume</span>}
                                                {log.intensity_rating && <span>⚡ {log.intensity_rating}</span>}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Empty State */}
                        {!hasActivity && (
                            <div className="rounded-xl border border-dashed border-gray-300 dark:border-zinc-700 p-12 text-center">
                                <p className="text-gray-500">
                                    No activity logged for this day.
                                </p>
                                <p className="text-sm text-gray-400 mt-2">
                                    Start logging your meals and workouts to track your progress!
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}
