'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Calendar, Dumbbell, Utensils, TrendingUp, Plus } from 'lucide-react'
import DailyMacroStats from '@/components/DailyMacroStats'

interface DietLog {
    id: string
    log_text: string
    created_at: string
}

interface WorkoutLog {
    id: string
    log_text: string
    created_at: string
    total_volume_kg?: number
}

export default function DashboardHome() {
    const router = useRouter()
    const supabase = createClient()
    const [currentDate] = useState(new Date())
    const [todayDiet, setTodayDiet] = useState<DietLog[]>([])
    const [todayWorkout, setTodayWorkout] = useState<WorkoutLog[]>([])
    const [loading, setLoading] = useState(true)
    const [username, setUsername] = useState('User')

    useEffect(() => {
        loadTodayActivity()
    }, [])

    const loadTodayActivity = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return

            // Get profile
            const { data: profile } = await supabase
                .from('profiles')
                .select('first_name, username')
                .eq('id', user.id)
                .single()

            if (profile) {
                setUsername(profile.first_name || profile.username || 'User')
            }

            const today = new Date()
            today.setHours(0, 0, 0, 0)
            const tomorrow = new Date(today)
            tomorrow.setDate(tomorrow.getDate() + 1)

            // Load today's diet
            const { data: dietData } = await supabase
                .from('diet_logs')
                .select('*')
                .eq('user_id', user.id)
                .gte('created_at', today.toISOString())
                .lt('created_at', tomorrow.toISOString())
                .order('created_at', { ascending: false })
                .limit(3)

            // Load today's workouts
            const { data: workoutData } = await supabase
                .from('workout_logs')
                .select('*')
                .eq('user_id', user.id)
                .gte('created_at', today.toISOString())
                .lt('created_at', tomorrow.toISOString())
                .order('created_at', { ascending: false })
                .limit(3)

            setTodayDiet(dietData || [])
            setTodayWorkout(workoutData || [])
        } catch (error) {
            console.error('Error loading today activity:', error)
        } finally {
            setLoading(false)
        }
    }

    const getDaysInMonth = () => {
        const year = currentDate.getFullYear()
        const month = currentDate.getMonth()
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

    const isToday = (date: Date | null) => {
        if (!date) return false
        const today = new Date()
        return date.toDateString() === today.toDateString()
    }

    const formatTime = (dateString: string) => {
        return new Date(dateString).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        })
    }

    const days = getDaysInMonth()
    const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold">Welcome back, {username}!</h1>
                <p className="text-gray-500">Here's your fitness dashboard for today.</p>
            </div>

            {/* Quick Stats */}
            <div className="flex flex-col gap-6">
                {/* Macros */}
                <DailyMacroStats />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Meals Count */}
                    <div className="rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 p-4">
                        <div className="flex items-center gap-3">
                            <div className="rounded-full bg-blue-100 dark:bg-blue-900/30 p-3">
                                <Utensils className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Meals Today</p>
                                <p className="text-2xl font-bold">{todayDiet.length}</p>
                            </div>
                        </div>
                    </div>

                    {/* Workout Count */}
                    <div className="rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 p-4">
                        <div className="flex items-center gap-3">
                            <div className="rounded-full bg-purple-100 dark:bg-purple-900/30 p-3">
                                <Dumbbell className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Workouts Today</p>
                                <p className="text-2xl font-bold">{todayWorkout.length}</p>
                            </div>
                        </div>
                    </div>

                    {/* Total Volume */}
                    <div className="rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 p-4">
                        <div className="flex items-center gap-3">
                            <div className="rounded-full bg-green-100 dark:bg-green-900/30 p-3">
                                <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">Total Volume</p>
                                <p className="text-2xl font-bold">
                                    {todayWorkout.reduce((sum, w) => sum + (w.total_volume_kg || 0), 0)} kg
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Mini Calendar */}
                <div className="rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold flex items-center gap-2">
                            <Calendar className="h-5 w-5" />
                            {monthName}
                        </h3>
                        <button
                            onClick={() => router.push('/dashboard/progress')}
                            className="text-sm text-blue-600 hover:underline"
                        >
                            View Full Calendar
                        </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1">
                        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
                            <div key={index} className="text-center text-xs font-medium text-gray-500 py-1">
                                {day}
                            </div>
                        ))}
                        {days.map((date, index) => (
                            <div
                                key={index}
                                className={`aspect-square flex items-center justify-center text-sm rounded ${!date
                                    ? 'invisible'
                                    : isToday(date)
                                        ? 'bg-black text-white dark:bg-white dark:text-black font-bold'
                                        : 'hover:bg-gray-100 dark:hover:bg-zinc-800'
                                    }`}
                            >
                                {date?.getDate()}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Today's Activity */}
                <div className="space-y-4">
                    {/* Workouts */}
                    <div className="rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 p-5">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="font-semibold flex items-center gap-2">
                                <Dumbbell className="h-4 w-4" />
                                Today's Workouts
                            </h3>
                            <button
                                onClick={() => router.push('/dashboard/workout')}
                                className="p-1 rounded-md hover:bg-gray-100 dark:hover:bg-zinc-800"
                            >
                                <Plus className="h-4 w-4" />
                            </button>
                        </div>
                        {todayWorkout.length > 0 ? (
                            <div className="space-y-2">
                                {todayWorkout.map(workout => (
                                    <div key={workout.id} className="text-sm p-2 rounded bg-gray-50 dark:bg-zinc-800/50">
                                        <div className="flex justify-between">
                                            <span className="truncate">{workout.log_text}</span>
                                            <span className="text-xs text-gray-500">{formatTime(workout.created_at)}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-6 text-gray-400 text-sm">
                                No workouts logged yet
                            </div>
                        )}
                    </div>

                    {/* Diet */}
                    <div className="rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 p-5">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="font-semibold flex items-center gap-2">
                                <Utensils className="h-4 w-4" />
                                Today's Meals
                            </h3>
                            <button
                                onClick={() => router.push('/dashboard/diet')}
                                className="p-1 rounded-md hover:bg-gray-100 dark:hover:bg-zinc-800"
                            >
                                <Plus className="h-4 w-4" />
                            </button>
                        </div>
                        {todayDiet.length > 0 ? (
                            <div className="space-y-2">
                                {todayDiet.map(meal => (
                                    <div key={meal.id} className="text-sm p-2 rounded bg-gray-50 dark:bg-zinc-800/50">
                                        <div className="flex justify-between">
                                            <span className="truncate">{meal.log_text}</span>
                                            <span className="text-xs text-gray-500">{formatTime(meal.created_at)}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-6 text-gray-400 text-sm">
                                No meals logged yet
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* AI Insight Teaser */}
            <div className="rounded-xl bg-gradient-to-r from-purple-500 to-blue-500 p-6 text-white">
                <h3 className="text-lg font-bold mb-2">📊 Track Your Progress</h3>
                <p className="text-sm mb-4 opacity-90">
                    View your complete activity history and get AI-powered insights in the Progress tab!
                </p>
                <button
                    onClick={() => router.push('/dashboard/progress')}
                    className="px-4 py-2 bg-white text-purple-600 rounded-md font-medium hover:bg-gray-100 text-sm"
                >
                    View Progress & Insights
                </button>
            </div>
        </div>
    )
}
