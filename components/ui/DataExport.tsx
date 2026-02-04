'use client'

import { useState } from 'react'

interface ExportData {
    todos?: unknown[]
    habits?: unknown[]
    scheduleItems?: unknown[]
}

interface DataExportProps {
    data: ExportData
}

export function DataExport({ data }: DataExportProps) {
    const [format, setFormat] = useState<'json' | 'csv'>('json')

    const exportToJSON = () => {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
        downloadBlob(blob, 'dashboard-export.json')
    }

    const exportToCSV = () => {
        // Convert todos to CSV
        if (data.todos && data.todos.length > 0) {
            const headers = Object.keys(data.todos[0] as object).join(',')
            const rows = data.todos.map(todo =>
                Object.values(todo as object).map(v =>
                    typeof v === 'string' ? `"${v}"` : v
                ).join(',')
            )
            const csv = [headers, ...rows].join('\n')
            const blob = new Blob([csv], { type: 'text/csv' })
            downloadBlob(blob, 'todos-export.csv')
        }
    }

    const downloadBlob = (blob: Blob, filename: string) => {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = filename
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
    }

    const handleExport = () => {
        if (format === 'json') {
            exportToJSON()
        } else {
            exportToCSV()
        }
    }

    return (
        <div className="flex items-center gap-2">
            <select
                value={format}
                onChange={(e) => setFormat(e.target.value as 'json' | 'csv')}
                className="px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm"
            >
                <option value="json">JSON</option>
                <option value="csv">CSV</option>
            </select>
            <button
                onClick={handleExport}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
            >
                📥 Export Data
            </button>
        </div>
    )
}
