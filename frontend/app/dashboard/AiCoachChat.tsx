'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, Bot, User, Loader2, Sparkles } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { apiPost } from '@/utils/api'

interface Message {
    role: 'user' | 'assistant'
    content: string
}

export default function AiCoachChat() {
    const [messages, setMessages] = useState<Message[]>([
        { role: 'assistant', content: "Hi! I'm Askisi, your AI fitness coach. How can I help you reach your goals today?" }
    ])
    const [input, setInput] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const messagesEndRef = useRef<HTMLDivElement>(null)
    const supabase = createClient()

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
    }

    useEffect(() => {
        scrollToBottom()
    }, [messages])

    const handleSend = async () => {
        if (!input.trim() || isLoading) return

        const userMessage = input.trim()
        setInput('')
        setMessages(prev => [...prev, { role: 'user', content: userMessage }])
        setIsLoading(true)

        try {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) return

            // Get user context (goals, etc) - we let the backend handle fetching fresh data
            // We just send the query for now
            const response = await apiPost(
                '/api/ai/advice',
                { query: userMessage },
                session.access_token
            )

            if (response.success) {
                if (response.advice || response.ai_advice) {
                    setMessages(prev => [...prev, {
                        role: 'assistant',
                        content: response.advice || response.ai_advice || "I'm not sure how to answer that."
                    }])
                }
            } else {
                setMessages(prev => [...prev, {
                    role: 'assistant',
                    content: "Sorry, I couldn't process that. Please try again."
                }])
            }
        } catch (error) {
            console.error('Chat error:', error)
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: "I'm having trouble connecting right now. Please check your connection."
            }])
        } finally {
            setIsLoading(false)
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSend()
        }
    }

    return (
        <div className="flex flex-col h-full bg-white dark:bg-black rounded-lg border border-gray-200 dark:border-zinc-800 overflow-hidden shadow-sm">
            {/* Header */}
            <div className="p-3 border-b border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-900 flex items-center gap-2">
                <div className="p-1.5 bg-black dark:bg-white rounded-lg">
                    <Sparkles className="h-4 w-4 text-white dark:text-black" />
                </div>
                <div className="flex-1">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">AI Coach</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Powered by Gemini 2.0</p>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg, idx) => (
                    <div
                        key={idx}
                        className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                    >
                        <div className={`
                            w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0
                            ${msg.role === 'user'
                                ? 'bg-gray-200 dark:bg-zinc-800'
                                : 'bg-black text-white dark:bg-white dark:text-black'}
                        `}>
                            {msg.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                        </div>

                        <div className={`
                            max-w-[80%] rounded-2xl px-4 py-2 text-sm
                            ${msg.role === 'user'
                                ? 'bg-black text-white dark:bg-white dark:text-black rounded-tr-none'
                                : 'bg-gray-100 text-gray-800 dark:bg-zinc-800 dark:text-gray-200 rounded-tl-none'}
                        `}>
                            {msg.content}
                        </div>
                    </div>
                ))}

                {isLoading && (
                    <div className="flex gap-3">
                        <div className="w-8 h-8 rounded-full bg-black text-white dark:bg-white dark:text-black flex items-center justify-center flex-shrink-0">
                            <Bot className="h-4 w-4" />
                        </div>
                        <div className="bg-gray-100 dark:bg-zinc-800 rounded-2xl rounded-tl-none px-4 py-2 flex items-center">
                            <div className="flex gap-1">
                                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                            </div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-3 border-t border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-900">
                <div className="relative flex items-center">
                    <textarea
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Message..."
                        className="w-full pl-4 pr-12 py-3 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-black text-sm focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white resize-none"
                        rows={1}
                        style={{ minHeight: '44px', maxHeight: '120px' }}
                    />
                    <button
                        onClick={handleSend}
                        disabled={!input.trim() || isLoading}
                        className="absolute right-2 p-2 bg-black text-white dark:bg-white dark:text-black rounded-lg opacity-90 hover:opacity-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center"
                    >
                        {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    </button>
                </div>
            </div>
        </div>
    )
}
