'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Loader2, Flame, Beef } from 'lucide-react'

export default function DailyMacroStats() {
    const [stats, setStats] = useState<{ calories: number, protein: number } | null>(null)
    const [loading, setLoading] = useState(true)
    const supabase = createClient()

    useEffect(() => {
        const fetchStats = async () => {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) return

            const todayStart = new Date()
            todayStart.setHours(0, 0, 0, 0)
            const todayStr = todayStart.toISOString()

            const { data: logs, error } = await supabase
                .from('diet_logs')
                .select('total_calories, total_protein')
                .eq('user_id', session.user.id)
                .gte('created_at', todayStr)

            if (logs) {
                const totalCals = logs.reduce((acc, log) => acc + (log.total_calories || 0), 0)
                const totalProt = logs.reduce((acc, log) => acc + (log.total_protein || 0), 0)
                setStats({ calories: totalCals, protein: totalProt })
            }
            setLoading(false)
        }

        fetchStats()

        // Listen for updates
        const handleUpdate = () => {
            console.log("Diet updated, refetching stats...")
            fetchStats()
        }

        window.addEventListener('diet-updated', handleUpdate)
        return () => window.removeEventListener('diet-updated', handleUpdate)
    }, [])

    if (loading) {
        return (
            <div className="flex gap-4 w-full">
                <div className="flex-1 h-24 rounded-xl bg-gray-100 dark:bg-zinc-800 animate-pulse" />
                <div className="flex-1 h-24 rounded-xl bg-gray-100 dark:bg-zinc-800 animate-pulse" />
            </div>
        )
    }

    if (!stats) return null

    return (
        <div className="grid grid-cols-2 gap-4 w-full">
            {/* Calories Card */}
            <div className="rounded-xl border border-orange-200 bg-orange-50 dark:bg-orange-900/10 dark:border-orange-900/30 p-4">
                <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                        <Flame className="h-5 w-5 text-orange-600 dark:text-orange-500" />
                    </div>
                    <span className="text-sm font-medium text-orange-900 dark:text-orange-200">Calories</span>
                </div>
                <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-bold text-gray-900 dark:text-white">
                        {Math.round(stats.calories)}
                    </span>
                    <span className="text-xs text-gray-500">kcal</span>
                </div>
            </div>

            {/* Protein Card */}
            <div className="rounded-xl border border-blue-200 bg-blue-50 dark:bg-blue-900/10 dark:border-blue-900/30 p-4">
                <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                        <Beef className="h-5 w-5 text-blue-600 dark:text-blue-500" />
                    </div>
                    <span className="text-sm font-medium text-blue-900 dark:text-blue-200">Protein</span>
                </div>
                <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-bold text-gray-900 dark:text-white">
                        {Math.round(stats.protein)}
                    </span>
                    <span className="text-xs text-gray-500">g</span>
                </div>
            </div>
        </div>
    )
}
