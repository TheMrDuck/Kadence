'use client'

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'

export default function AnalyticsDashboard() {
    // Mock Data
    const data = [
        { name: 'Mon', tasks: 4 },
        { name: 'Tue', tasks: 3 },
        { name: 'Wed', tasks: 7 },
        { name: 'Thu', tasks: 5 },
        { name: 'Fri', tasks: 8 },
        { name: 'Sat', tasks: 2 },
        { name: 'Sun', tasks: 6 },
    ]

    return (
        <div className="space-y-8">
            <h1 className="text-3xl font-bold">Producitivity Analytics</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-card p-6 rounded-xl border border-border shadow-sm">
                    <h2 className="text-xl font-semibold mb-4">Weekly Task Completion</h2>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={data}>
                                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                                <XAxis dataKey="name" fontSize={12} stroke="#888888" />
                                <YAxis fontSize={12} stroke="#888888" />
                                <Tooltip
                                    contentStyle={{ backgroundColor: 'var(--card)', borderRadius: '8px', border: '1px solid var(--border)' }}
                                    cursor={{ fill: 'transparent' }}
                                />
                                <Bar dataKey="tasks" fill="currentColor" className="fill-primary" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Placeholder for XP or Focus Stats */}
                <div className="bg-card p-6 rounded-xl border border-border shadow-sm flex flex-col items-center justify-center text-center">
                    <div className="p-4 rounded-full bg-primary/10 mb-4">
                        <span className="text-4xl">⚡</span>
                    </div>
                    <h3 className="text-2xl font-bold">1,250 XP</h3>
                    <p className="text-muted-foreground">Total gained this week</p>
                </div>
            </div>
        </div>
    )
}
