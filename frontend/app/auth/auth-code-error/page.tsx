'use client'

export default function AuthErrorPage() {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-white text-black dark:bg-black dark:text-white">
            <h1 className="text-2xl font-bold">Authentication Error</h1>
            <p className="mt-2 text-gray-500">Something went wrong nicely confirming your email.</p>
            <a href="/" className="mt-4 underline">Go back home</a>
        </div>
    )
}
