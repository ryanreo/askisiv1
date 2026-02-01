'use client'
import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { Loader2, Plus, Trash2 } from 'lucide-react'
import { apiPost } from '@/utils/api'

interface Exercise {
    exercise_name: string
    sets: string
    reps: string
    weight_kg: string
}

export default function WorkoutPage() {
    const supabase = createClient()
    const router = useRouter()
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [aiFeedback, setAiFeedback] = useState<string | null>(null)
    const [exercises, setExercises] = useState<Exercise[]>([
        { exercise_name: '', sets: '', reps: '', weight_kg: '' }
    ])

    const addExercise = () => {
        setExercises([...exercises, { exercise_name: '', sets: '', reps: '', weight_kg: '' }])
    }

    const removeExercise = (index: number) => {
        setExercises(exercises.filter((_, i) => i !== index))
    }

    const handleChange = (index: number, field: keyof Exercise, value: string) => {
        const newExercises = [...exercises]
        newExercises[index][field] = value
        setExercises(newExercises)
    }

    const handleSaveWorkout = async () => {
        setLoading(true)
        setError(null)
        setAiFeedback(null)

        try {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) {
                setError('Please log in to continue')
                setLoading(false)
                return
            }

            // Create log text
            const logText = exercises.map(e =>
                `${e.exercise_name} ${e.sets}x${e.reps} ${e.weight_kg}kg`
            ).join(', ')

            // Call backend API
            const response = await apiPost(
                '/api/workout/log',
                {
                    log_text: logText,
                    exercises: exercises.map(e => ({
                        exercise_name: e.exercise_name,
                        sets: e.sets,
                        reps: e.reps,
                        weight_kg: e.weight_kg
                    }))
                },
                session.access_token
            )

            if (response.success) {
                setAiFeedback(response.ai_feedback || 'Great workout!')
                // Wait a bit to show feedback, then redirect
                setTimeout(() => {
                    router.push('/dashboard')
                }, 2000)
            } else {
                setError(response.error || 'Failed to log workout')
            }
        } catch (err) {
            setError('An unexpected error occurred')
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="max-w-3xl">
            <h1 className="text-3xl font-bold mb-6">Log Workout</h1>

            {error && (
                <div className="mb-4 p-3 rounded-md bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm">
                    {error}
                </div>
            )}

            {aiFeedback && (
                <div className="mb-4 p-4 rounded-xl border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20">
                    <p className="font-medium text-green-900 dark:text-green-100 mb-1">AI Coach Feedback:</p>
                    <p className="text-sm text-green-800 dark:text-green-200">{aiFeedback}</p>
                </div>
            )}

            <div className="space-y-6">
                {exercises.map((ex, i) => (
                    <div key={i} className="rounded-xl border border-gray-200 p-4 dark:border-zinc-800 bg-white dark:bg-zinc-900/30">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-medium">Exercise {i + 1}</h3>
                            {exercises.length > 1 && (
                                <button onClick={() => removeExercise(i)} className="text-red-500">
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            )}
                        </div>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div className="col-span-2">
                                <label className="text-xs text-gray-500 mb-1 block">Exercise Name</label>
                                <input
                                    placeholder="e.g. Bench Press"
                                    className="w-full rounded-md border p-2 text-sm dark:bg-black dark:border-zinc-700"
                                    value={ex.exercise_name}
                                    onChange={(e) => handleChange(i, 'exercise_name', e.target.value)}
                                />
                            </div>
                            <div className="grid grid-cols-3 gap-2">
                                <div>
                                    <label className="text-xs text-gray-500 mb-1 block">Sets</label>
                                    <input
                                        type="number"
                                        placeholder="3"
                                        className="w-full rounded-md border p-2 text-sm dark:bg-black dark:border-zinc-700"
                                        value={ex.sets}
                                        onChange={(e) => handleChange(i, 'sets', e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="text-xs text-gray-500 mb-1 block">Reps</label>
                                    <input
                                        type="number"
                                        placeholder="10"
                                        className="w-full rounded-md border p-2 text-sm dark:bg-black dark:border-zinc-700"
                                        value={ex.reps}
                                        onChange={(e) => handleChange(i, 'reps', e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="text-xs text-gray-500 mb-1 block">Weight (kg)</label>
                                    <input
                                        type="number"
                                        placeholder="60"
                                        className="w-full rounded-md border p-2 text-sm dark:bg-black dark:border-zinc-700"
                                        value={ex.weight_kg}
                                        onChange={(e) => handleChange(i, 'weight_kg', e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                ))}

                <button
                    onClick={addExercise}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 py-4 text-sm font-medium text-gray-600 hover:bg-gray-50 dark:border-zinc-700 dark:text-gray-400"
                >
                    <Plus className="h-4 w-4" /> Add Exercise
                </button>

                <button
                    onClick={handleSaveWorkout}
                    disabled={loading}
                    className="w-full rounded-md bg-black py-3 font-bold text-white hover:bg-zinc-800 dark:bg-white dark:text-black disabled:opacity-50"
                >
                    {loading ? <Loader2 className="animate-spin mx-auto" /> : "Save Workout & Get AI Feedback"}
                </button>
            </div>
        </div>
    )
}
