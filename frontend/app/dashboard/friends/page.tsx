'use client'
import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Search, User } from 'lucide-react'

export default function FriendsPage() {
    const supabase = createClient()
    const [searchTerm, setSearchTerm] = useState('')
    const [users, setUsers] = useState<any[]>([])
    const [selectedUser, setSelectedUser] = useState<any>(null)
    const [friendWorkouts, setFriendWorkouts] = useState<any[]>([])
    const [searching, setSearching] = useState(false)

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault()
        setSearching(true)
        setSelectedUser(null)
        setFriendWorkouts([])

        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .ilike('username', `%${searchTerm}%`)
            .eq('public_profile', true) // Only public profiles

        if (data) setUsers(data)
        setSearching(false)
    }

    const handleViewUser = async (user: any) => {
        setSelectedUser(user)
        const { data } = await supabase
            .from('workout_logs')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(5)

        if (data) setFriendWorkouts(data)
    }

    return (
        <div className="max-w-4xl space-y-8">
            <div>
                <h1 className="text-3xl font-bold mb-2">Friends & Community</h1>
                <p className="text-gray-500">Find users and see their progress.</p>
            </div>

            {/* Search */}
            <form onSubmit={handleSearch} className="flex gap-2">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search by username..."
                        className="w-full rounded-md border p-3 pl-10 text-sm dark:bg-black dark:border-zinc-800"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <button
                    type="submit"
                    disabled={searching}
                    className="rounded-md bg-black px-6 font-bold text-white hover:bg-zinc-800 dark:bg-white dark:text-black"
                >
                    {searching ? "..." : "Search"}
                </button>
            </form>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                {/* Results List */}
                <div className="space-y-4">
                    <h3 className="font-semibold text-gray-500 uppercase tracking-wider text-xs">Users Found</h3>
                    {users.length === 0 && <p className="text-sm text-gray-400">No users found.</p>}
                    {users.map(user => (
                        <div
                            key={user.id}
                            onClick={() => handleViewUser(user)}
                            className="flex items-center gap-4 rounded-lg border p-4 hover:bg-gray-50 cursor-pointer transition dark:border-zinc-800 dark:hover:bg-zinc-900"
                        >
                            <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center dark:bg-zinc-800">
                                <User className="h-5 w-5 text-gray-500" />
                            </div>
                            <div>
                                <p className="font-medium">{user.username}</p>
                                <p className="text-xs text-gray-500">{user.first_name} {user.last_name}</p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Profile View */}
                <div className="rounded-xl border bg-gray-50 p-6 dark:bg-zinc-900/50 dark:border-zinc-800 min-h-[300px]">
                    {!selectedUser ? (
                        <div className="flex h-full items-center justify-center text-gray-400">
                            Select a user to view their progress
                        </div>
                    ) : (
                        <div className="space-y-6">
                            <div className="flex items-center gap-4 border-b pb-4 dark:border-zinc-800">
                                <div className="h-16 w-16 rounded-full bg-black flex items-center justify-center text-white text-2xl uppercase">
                                    {selectedUser.username[0]}
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold">{selectedUser.username}</h2>
                                    <p className="text-sm text-gray-500">Goal: Unspecified</p>
                                </div>
                            </div>

                            <div>
                                <h3 className="font-semibold mb-3">Recent Workouts</h3>
                                <div className="space-y-3">
                                    {friendWorkouts.length === 0 && <p className="text-sm text-gray-400">No public workouts.</p>}
                                    {friendWorkouts.map(log => (
                                        <div key={log.id} className="rounded-md bg-white p-3 text-sm shadow-sm dark:bg-black border dark:border-zinc-800">
                                            <p className="font-medium">{log.log_text}</p>
                                            <p className="text-xs text-gray-400 mt-1">{new Date(log.created_at).toLocaleDateString()}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
