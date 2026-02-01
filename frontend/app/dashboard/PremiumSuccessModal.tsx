'use client'
import { CheckCircle, Sparkles, Zap } from 'lucide-react'

interface PremiumSuccessModalProps {
    isOpen: boolean
    onClose: () => void
}

export default function PremiumSuccessModal({ isOpen, onClose }: PremiumSuccessModalProps) {
    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
            <div className="relative w-full max-w-md rounded-2xl bg-gradient-to-br from-purple-500 to-blue-500 p-8 shadow-2xl text-white text-center animate-in zoom-in duration-300">
                {/* Celebration Icon */}
                <div className="mb-4 flex justify-center">
                    <div className="rounded-full bg-white/20 p-4 backdrop-blur">
                        <CheckCircle className="h-16 w-16 text-white" strokeWidth={2} />
                    </div>
                </div>

                {/* Title with sparkles */}
                <div className="flex items-center justify-center gap-2 mb-2">
                    <Sparkles className="h-5 w-5 text-yellow-300" />
                    <h2 className="text-3xl font-bold">Welcome to Premium!</h2>
                    <Sparkles className="h-5 w-5 text-yellow-300" />
                </div>

                {/* Appreciation Message */}
                <p className="text-lg mb-6 opacity-90">
                    Thank you for upgrading! 🎉
                </p>

                {/* Features Unlocked */}
                <div className="bg-white/10 backdrop-blur rounded-lg p-4 mb-6 text-left">
                    <div className="flex items-center gap-2 mb-3">
                        <Zap className="h-5 w-5 text-yellow-300" />
                        <h3 className="font-semibold">You now have access to:</h3>
                    </div>
                    <ul className="space-y-2 text-sm">
                        <li className="flex items-center gap-2">
                            <span className="text-yellow-300">✓</span>
                            Unlimited AI-powered insights
                        </li>
                        <li className="flex items-center gap-2">
                            <span className="text-yellow-300">✓</span>
                            Personal AI fitness coach
                        </li>
                        <li className="flex items-center gap-2">
                            <span className="text-yellow-300">✓</span>
                            Advanced progress analytics
                        </li>
                        <li className="flex items-center gap-2">
                            <span className="text-yellow-300">✓</span>
                            Personalized meal & workout plans
                        </li>
                    </ul>
                </div>

                {/* CTA Button */}
                <button
                    onClick={onClose}
                    className="w-full rounded-lg bg-white text-purple-600 py-3 font-bold hover:bg-gray-100 transition-colors"
                >
                    Start Exploring! 🚀
                </button>

                <p className="text-xs mt-4 opacity-75">
                    Your premium features are active now!
                </p>
            </div>
        </div>
    )
}
