'use client'
import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { X, Check, Zap, TrendingUp, Brain, Shield } from 'lucide-react'
import { apiPost } from '@/utils/api'
import PremiumSuccessModal from './PremiumSuccessModal'

interface PremiumModalProps {
    isOpen: boolean
    onClose: () => void
}

export default function PremiumModal({ isOpen, onClose }: PremiumModalProps) {
    const supabase = createClient()
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly'>('monthly')
    const [phoneNumber, setPhoneNumber] = useState('')
    const [showSuccessModal, setShowSuccessModal] = useState(false)

    const plans = {
        monthly: { price: 1, label: '1 KSH/month', description: 'Billed monthly' },
        yearly: { price: 1, label: '1 KSH/year', description: 'Best value!' }
    }

    const benefits = [
        { icon: Brain, text: 'Unlimited AI coaching conversations' },
        { icon: TrendingUp, text: 'Advanced progress analytics & insights' },
        { icon: Zap, text: 'Personalized meal & workout plans' },
        { icon: Shield, text: 'Priority support' },
        { icon: Check, text: 'Export your data anytime' },
        { icon: Check, text: 'Ad-free experience' }
    ]

    const checkPremiumStatus = async () => {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return false

        const { data: profile } = await supabase
            .from('profiles')
            .select('is_premium')
            .eq('id', user.id)
            .single()

        return profile?.is_premium || false
    }

    const handlePayment = async () => {
        setLoading(true)
        setError(null)

        try {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) {
                setError('Please log in to continue')
                setLoading(false)
                return
            }

            // Validate phone number (Kenyan format)
            if (!phoneNumber.match(/^254[17]\d{8}$/)) {
                setError('Please enter a valid Kenyan phone number (254XXXXXXXXX)')
                setLoading(false)
                return
            }

            const amount = plans[selectedPlan].price

            const response = await apiPost(
                '/api/payment/initiate',
                {
                    phone_number: phoneNumber,
                    amount: amount
                },
                session.access_token
            )

            if (response.success) {
                alert('Payment request sent! Please check your phone to complete the payment.')

                // Poll for premium status (check every 3 seconds for 60 seconds)
                let attempts = 0
                const maxAttempts = 20
                const pollInterval = setInterval(async () => {
                    attempts++
                    const isPremium = await checkPremiumStatus()

                    if (isPremium) {
                        clearInterval(pollInterval)
                        setLoading(false)
                        onClose()
                        setShowSuccessModal(true)
                    } else if (attempts >= maxAttempts) {
                        clearInterval(pollInterval)
                        setLoading(false)
                    }
                }, 3000)
            } else {
                setError(response.error || 'Payment failed. Please try again.')
                setLoading(false)
            }
        } catch (err) {
            setError('An unexpected error occurred')
            console.error(err)
            setLoading(false)
        }
    }

    if (!isOpen) return (
        <>
            <PremiumSuccessModal
                isOpen={showSuccessModal}
                onClose={() => {
                    setShowSuccessModal(false)
                    window.location.reload() // Refresh to update UI
                }}
            />
        </>
    )

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="relative w-full max-w-2xl rounded-2xl bg-white dark:bg-zinc-900 shadow-2xl max-h-[90vh] overflow-y-auto">
                {/* Close button */}
                <button
                    onClick={onClose}
                    className="absolute right-4 top-4 rounded-full p-2 hover:bg-gray-100 dark:hover:bg-zinc-800"
                >
                    <X className="h-5 w-5" />
                </button>

                {/* Header */}
                <div className="border-b border-gray-200 dark:border-zinc-800 p-6 pb-4">
                    <div className="flex items-center gap-2 mb-2">
                        <Zap className="h-6 w-6 text-yellow-500" />
                        <h2 className="text-2xl font-bold">Upgrade to Premium</h2>
                    </div>
                    <p className="text-gray-600 dark:text-gray-400">
                        Unlock the full potential of your fitness journey
                    </p>
                </div>

                {/* Benefits */}
                <div className="p-6 space-y-3">
                    <h3 className="font-semibold mb-4">Premium Benefits:</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {benefits.map((benefit, index) => {
                            const Icon = benefit.icon
                            return (
                                <div key={index} className="flex items-start gap-3">
                                    <div className="rounded-full bg-green-100 dark:bg-green-900/30 p-2">
                                        <Icon className="h-4 w-4 text-green-600 dark:text-green-400" />
                                    </div>
                                    <span className="text-sm">{benefit.text}</span>
                                </div>
                            )
                        })}
                    </div>
                </div>

                {/* Plan Selection */}
                <div className="px-6 pb-6">
                    <h3 className="font-semibold mb-3">Choose Your Plan:</h3>
                    <div className="grid grid-cols-2 gap-3">
                        {Object.entries(plans).map(([key, plan]) => (
                            <button
                                key={key}
                                onClick={() => setSelectedPlan(key as 'monthly' | 'yearly')}
                                className={`rounded-lg border-2 p-4 text-left transition-all ${selectedPlan === key
                                    ? 'border-black dark:border-white bg-gray-50 dark:bg-zinc-800'
                                    : 'border-gray-200 dark:border-zinc-700 hover:border-gray-300'
                                    }`}
                            >
                                <div className="font-bold text-lg">{plan.label}</div>
                                <div className="text-sm text-gray-500">{plan.description}</div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Payment Section */}
                <div className="border-t border-gray-200 dark:border-zinc-800 p-6">
                    <h3 className="font-semibold mb-3">Payment Details:</h3>

                    {error && (
                        <div className="mb-4 p-3 rounded-md bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm">
                            {error}
                        </div>
                    )}

                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium mb-2">
                                M-Pesa Phone Number
                            </label>
                            <input
                                type="tel"
                                placeholder="254712345678"
                                value={phoneNumber}
                                onChange={(e) => setPhoneNumber(e.target.value)}
                                className="w-full rounded-md border border-gray-300 dark:border-zinc-700 p-3 text-sm dark:bg-black"
                            />
                            <p className="text-xs text-gray-500 mt-1">
                                Format: 254XXXXXXXXX (Kenyan number)
                            </p>
                        </div>

                        <button
                            onClick={handlePayment}
                            disabled={loading || !phoneNumber}
                            className="w-full rounded-md bg-black dark:bg-white text-white dark:text-black py-3 font-bold hover:bg-zinc-800 dark:hover:bg-gray-200 disabled:opacity-50"
                        >
                            {loading ? 'Processing...' : `Pay ${plans[selectedPlan].label} with M-Pesa`}
                        </button>

                        <p className="text-xs text-center text-gray-500">
                            Secure payment via Safaricom M-Pesa. You'll receive an STK push on your phone.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
