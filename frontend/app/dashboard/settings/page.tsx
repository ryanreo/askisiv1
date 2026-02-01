'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Check, Loader2, Sparkles, AlertCircle } from 'lucide-react'

// Define personality options
const PERSONALITIES = [
    {
        id: 'motivating',
        name: 'Motivating',
        description: 'High energy, positive reinforcement. Your biggest cheerleader! 🎉',
        icon: '🎉'
    },
    {
        id: 'drill_sergeant',
        name: 'Drill Sergeant',
        description: 'Strict, demanding, no excuses. Pushes you to your limit. 🪖',
        icon: '🪖'
    },
    {
        id: 'friend',
        name: 'Gym Buddy',
        description: 'Casual, relaxed, friendly. Like training with a friend. 🤜🤛',
        icon: '🤜🤛'
    },
    {
        id: 'analytical',
        name: 'Scientist',
        description: 'Data-driven, precise, educational. Explains the "why". 🧪',
        icon: '🧪'
    },
    {
        id: 'stoic',
        name: 'Stoic',
        description: 'Calm, disciplined, philosophical. Focus on mental fortitude. 🗿',
        icon: '🗿'
    }
]

export default function SettingsPage() {
    const [selectedPersonality, setSelectedPersonality] = useState('motivating')
    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
    const supabase = createClient()

    useEffect(() => {
        const fetchSettings = async () => {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) return

            const { data, error } = await supabase
                .from('profiles')
                .select('coach_personality')
                .eq('id', session.user.id)
                .single()

            if (data?.coach_personality) {
                setSelectedPersonality(data.coach_personality)
            }
            setIsLoading(false)
        }

        fetchSettings()
    }, [])

    const handleSave = async (personalityId: string) => {
        setIsSaving(true)
        setMessage(null)
        setSelectedPersonality(personalityId)

        try {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) return

            const { error } = await supabase
                .from('profiles')
                .update({ coach_personality: personalityId })
                .eq('id', session.user.id)

            if (error) throw error

            setMessage({ type: 'success', text: 'Coach personality updated successfully!' })
        } catch (error) {
            console.error('Error updating personality:', error)
            setMessage({ type: 'error', text: 'Failed to update settings. Please try again.' })
        } finally {
            setIsSaving(false)
            // Clear success message after 3 seconds
            setTimeout(() => {
                setMessage(null)
            }, 3000)
        }
    }

    if (isLoading) {
        return (
            <div className="flex h-96 items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
            </div>
        )
    }

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
                <p className="text-gray-500 dark:text-gray-400 mt-2">Customize your experience and AI coach.</p>
            </div>

            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-zinc-800 p-6 md:p-8">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-black dark:bg-white rounded-lg">
                        <Sparkles className="h-5 w-5 text-white dark:text-black" />
                    </div>
                    <div>
                        <h2 className="text-xl font-semibold">AI Coach Personality</h2>
                        <p className="text-sm text-gray-500">Choose how your AI coach communicates with you.</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {PERSONALITIES.map((personality) => (
                        <button
                            key={personality.id}
                            onClick={() => handleSave(personality.id)}
                            className={`
                                relative flex items-start text-left gap-4 p-4 rounded-xl border transition-all
                                ${selectedPersonality === personality.id
                                    ? 'border-black bg-gray-50 dark:border-white dark:bg-zinc-800 ring-1 ring-black dark:ring-white'
                                    : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50 dark:border-zinc-700 dark:hover:border-zinc-600 dark:hover:bg-zinc-800/50'}
                            `}
                        >
                            <span className="text-2xl">{personality.icon}</span>
                            <div>
                                <h3 className="font-semibold text-gray-900 dark:text-white">
                                    {personality.name}
                                </h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                    {personality.description}
                                </p>
                            </div>
                            {selectedPersonality === personality.id && (
                                <div className="absolute top-4 right-4">
                                    <Check className="h-4 w-4 text-black dark:text-white" />
                                </div>
                            )}
                        </button>
                    ))}
                </div>

                {message && (
                    <div className={`mt-6 p-4 rounded-lg flex items-center gap-3 text-sm font-medium ${message.type === 'success'
                            ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400 border border-green-200 dark:border-green-800'
                            : 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400 border border-red-200 dark:border-red-800'
                        }`}>
                        {message.type === 'success' ? <Check className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                        {message.text}
                    </div>
                )}
            </div>
        </div>
    )
}
