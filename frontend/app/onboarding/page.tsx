'use client'
import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import clsx from 'clsx'

const GOALS = [
    "Build Muscle Mass",
    "Increase Strength",
    "Lose Body Fat / Get Shredded",
    "Improve Athletic Performance",
    "Chest and Arm Definition",
    "Tone and Sculpt",
    "Glute and Leg Development",
    "Weight Loss / Calorie Burning",
    "Improve Flexibility and Posture",
    "Post-Pregnancy Fitness",
    "General Health & Longevity",
    "Improve Endurance",
    "Mental Well-being",
    "Flexibility & Mobility"
]

export default function OnboardingPage() {
    const router = useRouter()
    const supabase = createClient()
    const [loading, setLoading] = useState(false)

    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        age: '',
        gender: '', // male, female, non_binary
        height: '',
        weight: '',
        goal: '',
        username: ''
    })

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value })
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            setLoading(false)
            return // Handle error
        }

        // Update Profile
        const { error: profileError } = await supabase
            .from('profiles')
            .update({
                first_name: formData.firstName,
                last_name: formData.lastName,
                age: parseInt(formData.age),
                gender: formData.gender,
                height: parseFloat(formData.height),
                weight: parseFloat(formData.weight),
                username: formData.username
            })
            .eq('id', user.id)

        if (profileError) {
            console.error("Profile Error", profileError)
            // Show user error
        }

        // Insert Goal
        const { error: goalError } = await supabase
            .from('goals')
            .insert({
                user_id: user.id,
                primary_goal: formData.goal
            })

        if (goalError) {
            console.error("Goal Error", goalError)
        }

        setLoading(false)
        if (!profileError && !goalError) {
            router.push('/dashboard')
        }
    }

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-white px-4 py-12 text-black dark:bg-black dark:text-white">
            <div className="w-full max-w-2xl space-y-8">
                <div className="text-center">
                    <h2 className="text-3xl font-bold">Tell us about yourself</h2>
                    <p className="mt-2 text-gray-500">To tailor your askisi experience.</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        {/* Name */}
                        <div>
                            <label className="block text-sm font-medium">First Name</label>
                            <input name="firstName" required onChange={handleChange} className="mt-1 block w-full rounded-md border border-gray-300 p-2 dark:bg-zinc-900" />
                        </div>
                        <div>
                            <input name="lastName" required onChange={handleChange} className="mt-1 block w-full rounded-md border border-gray-300 p-2 dark:bg-zinc-900" />
                        </div>

                        <div>
                            <label className="block text-sm font-medium">Username</label>
                            <input name="username" required onChange={handleChange} className="mt-1 block w-full rounded-md border border-gray-300 p-2 dark:bg-zinc-900" />
                        </div>

                        {/* Age & Gender */}
                        <div>
                            <label className="block text-sm font-medium">Age</label>
                            <input name="age" type="number" required onChange={handleChange} className="mt-1 block w-full rounded-md border border-gray-300 p-2 dark:bg-zinc-900" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium">Gender</label>
                            <select name="gender" required onChange={handleChange} className="mt-1 block w-full rounded-md border border-gray-300 p-2 dark:bg-zinc-900">
                                <option value="">Select...</option>
                                <option value="male">Male</option>
                                <option value="female">Female</option>
                                <option value="non_binary">Non-Binary</option>
                            </select>
                        </div>

                        {/* Stats */}
                        <div>
                            <label className="block text-sm font-medium">Height (cm)</label>
                            <input name="height" type="number" step="0.1" required onChange={handleChange} className="mt-1 block w-full rounded-md border border-gray-300 p-2 dark:bg-zinc-900" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium">Weight (kg)</label>
                            <input name="weight" type="number" step="0.1" required onChange={handleChange} className="mt-1 block w-full rounded-md border border-gray-300 p-2 dark:bg-zinc-900" />
                        </div>
                    </div>

                    {/* Goals */}
                    <div>
                        <label className="block text-lg font-medium mb-3">What is your primary goal?</label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {GOALS.map((g) => (
                                <button
                                    key={g}
                                    type="button"
                                    onClick={() => setFormData({ ...formData, goal: g })}
                                    className={clsx(
                                        "rounded-lg border p-3 text-left transition-all",
                                        formData.goal === g
                                            ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
                                            : "border-gray-200 hover:border-gray-400 dark:border-zinc-800 dark:hover:border-zinc-600"
                                    )}
                                >
                                    {g}
                                </button>
                            ))}
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading || !formData.goal}
                        className="w-full rounded-md bg-black py-4 font-bold text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-black"
                    >
                        {loading ? <Loader2 className="animate-spin mx-auto" /> : "Create Profile"}
                    </button>
                </form>
            </div>
        </div>
    )
}
