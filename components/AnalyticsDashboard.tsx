'use client'

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import ClientOnly from './ClientOnly'
import { useState, useEffect } from 'react'

export default function AnalyticsDashboard() {
    // Real Data State
    const [data, setData] = useState<{ name: string, tasks: number }[]>([])
    const [xp, setXp] = useState(0)

    useEffect(() => {
        fetch('/api/stats')
            .then(res => res.json())
            .then(json => {
                if (json.success) {
                    setData(json.chartData)
                    setXp(json.totalXp)
                }
            })
            .catch(err => console.error(err))
    }, [])

    return (
        <div className="space-y-8">
            <h1 className="text-3xl font-bold">Producitivity Analytics</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-card p-6 rounded-xl border border-border shadow-sm">
                    <h2 className="text-xl font-semibold mb-4">Weekly Task Completion</h2>
                    <div className="h-[300px] w-full">
                        <ClientOnly fallback={<div className="h-full flex items-center justify-center text-muted-foreground">Loading chart...</div>}>
                            {data.length > 0 ? (
                                <ResponsiveContainer width="99%" height="100%" minWidth={0}>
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
                            ) : (
                                <div className="h-full flex items-center justify-center text-muted-foreground">
                                    Loading stats...
                                </div>
                            )}
                        </ClientOnly>
                    </div>
                </div>

                {/* XP Stats */}
                <div className="bg-card p-6 rounded-xl border border-border shadow-sm flex flex-col items-center justify-center text-center">
                    <div className="p-4 rounded-full bg-primary/10 mb-4 animate-bounce">
                        <span className="text-4xl">⚡</span>
                    </div>
                    <h3 className="text-4xl font-bold text-primary">{xp} XP</h3>
                    <p className="text-muted-foreground mt-2">Total Power Level</p>
                </div>
            </div>
        </div>
    )
}
