'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
    Home,
    Dumbbell,
    Utensils,
    TrendingUp,
    Settings,
    Moon,
    Sun,
    LogOut
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import clsx from 'clsx'
import { twMerge } from 'tailwind-merge'
import PremiumModal from './PremiumModal'
import AiCoachChat from './AiCoachChat'

const NAV_ITEMS = [
    { name: 'Home', href: '/dashboard', icon: Home },
    { name: 'Workout', href: '/dashboard/workout', icon: Dumbbell },
    { name: 'Diet', href: '/dashboard/diet', icon: Utensils },
    { name: 'Progress', href: '/dashboard/progress', icon: TrendingUp },
]

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const pathname = usePathname()
    const router = useRouter()
    const supabase = createClient()
    const [darkMode, setDarkMode] = useState(false)
    const [showPremiumModal, setShowPremiumModal] = useState(false)
    const [isPremium, setIsPremium] = useState(false)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const checkPremiumStatus = async () => {
            const { data: { user } } = await supabase.auth.getUser()
            if (user) {
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('is_premium')
                    .eq('id', user.id)
                    .single()

                if (profile) setIsPremium(profile.is_premium || false)
            }
            setLoading(false)
        }
        checkPremiumStatus()
    }, [])

    const toggleTheme = () => {
        setDarkMode(!darkMode)
        if (document.documentElement.classList.contains('dark')) {
            document.documentElement.classList.remove('dark')
        } else {
            document.documentElement.classList.add('dark')
        }
    }

    const handleSignOut = async () => {
        await supabase.auth.signOut()
        router.push('/')
    }

    return (
        <div className="flex min-h-screen bg-white text-black dark:bg-black dark:text-white">
            {/* Premium Modal */}
            <PremiumModal
                isOpen={showPremiumModal}
                onClose={() => setShowPremiumModal(false)}
            />

            {/* Left Sidebar */}
            <aside className="w-64 border-r border-gray-200 p-6 dark:border-zinc-800 hidden md:flex flex-col justify-between sticky top-0 h-screen">
                <div>
                    <div className="mb-10 flex items-center gap-2">
                        <span className="text-2xl font-bold tracking-tighter">askisi</span>
                    </div>

                    <nav className="space-y-2">
                        {NAV_ITEMS.map((item) => {
                            const Icon = item.icon
                            const isActive = pathname === item.href
                            return (
                                <Link
                                    key={item.name}
                                    href={item.href}
                                    className={twMerge(
                                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                                        isActive
                                            ? "bg-black text-white dark:bg-white dark:text-black"
                                            : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-zinc-800"
                                    )}
                                >
                                    <Icon className="h-5 w-5" />
                                    {item.name}
                                </Link>
                            )
                        })}
                    </nav>

                    <div className="mt-8 border-t border-gray-200 pt-8 dark:border-zinc-800">
                        <div className="space-y-2">
                            <button
                                onClick={toggleTheme}
                                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-zinc-800"
                            >
                                {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                                {darkMode ? "Light Mode" : "Dark Mode"}
                            </button>
                            <Link
                                href="/dashboard/settings"
                                className={twMerge(
                                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                                    pathname === '/dashboard/settings'
                                        ? "bg-black text-white dark:bg-white dark:text-black"
                                        : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-zinc-800"
                                )}
                            >
                                <Settings className="h-5 w-5" />
                                Settings
                            </Link>
                        </div>
                    </div>
                </div>

                <div>
                    <button
                        onClick={handleSignOut}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/10"
                    >
                        <LogOut className="h-5 w-5" />
                        Sign Out
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 p-8 overflow-y-auto">
                {children}
            </main>

            {/* Right AI Sidebar (Desktop) */}
            <aside className="w-80 border-l border-gray-200 bg-gray-50 p-6 dark:border-zinc-800 dark:bg-zinc-900/50 hidden lg:block sticky top-0 h-screen">
                <div className="h-full flex flex-col">
                    {loading ? (
                        <div className="flex-1 flex items-center justify-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black dark:border-white"></div>
                        </div>
                    ) : isPremium ? (
                        <AiCoachChat />
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-center p-4 space-y-4">
                            <div className="p-4 bg-gray-100 dark:bg-zinc-800 rounded-full">
                                <span className="text-4xl">🔒</span>
                            </div>
                            <div>
                                <h3 className="font-bold text-lg">AI Coach Locked</h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                                    Upgrade to Premium to get unlimited access to your personal AI fitness coach.
                                </p>
                            </div>
                        </div>
                    )}

                    {!isPremium && !loading && (
                        <div className="mt-4">
                            <button
                                onClick={() => setShowPremiumModal(true)}
                                className="w-full rounded-md bg-black py-2 text-sm font-bold text-white shadow-lg hover:bg-zinc-800 dark:bg-white dark:text-black transition-all hover:scale-105"
                            >
                                Upgrade to Premium
                            </button>
                        </div>
                    )}
                </div>
            </aside>
        </div>
    )
}
