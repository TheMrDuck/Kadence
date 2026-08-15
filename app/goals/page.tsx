import GoalManagement from '@/components/goals/GoalManagement'
import { getGoals } from '@/lib/services/goals'
import { getExamsWithCountdown } from '@/lib/data'
import { getUserIdFromCookies } from '@/lib/auth'
import { redirect } from 'next/navigation'
import ExamCountdownSection from '@/components/ExamCountdownSection'

export const dynamic = 'force-dynamic'

export default async function GoalsPage() {
    const { userId, authenticated } = await getUserIdFromCookies()

    if (!authenticated || !userId) {
        redirect('/login')
    }

    const [goals, examsData] = await Promise.all([
        getGoals(userId),
        getExamsWithCountdown(userId),
    ])

    return (
        <>
            {/* ── Journal Page Header ── */}
            <div className="journal-page-header">
                <p className="type-overline" style={{ marginBottom: '0.25rem' }}>Chapter</p>
                <h1 className="journal-page-date">Goals & Milestones</h1>
                <p className="journal-page-entry-line">
                    Your objectives, chapter by chapter.
                </p>
            </div>

            {/* ── Two-column editorial layout ── */}
            <div className="editorial-grid overflow-x-hidden">

                {/* Primary — Goal management */}
                <div className="journal-section">
                    <GoalManagement initialGoals={JSON.parse(JSON.stringify(goals))} />
                </div>

                {/* Secondary — Exam chapter markers */}
                <div className="journal-section">
                    {/* Exam countdown + manager — always shown on Goals page */}
                    <div className="note-card note-blush">
                        <div className="chapter-header" style={{ marginBottom: '0.75rem' }}>
                            <span className="chapter-number">§ Exams</span>
                            <span className="chapter-title" style={{ fontSize: '1rem' }}>
                                Chapter Markers
                            </span>
                        </div>
                        <p
                            style={{
                                fontFamily: 'var(--font-body)',
                                fontSize: '0.875rem',
                                fontStyle: 'italic',
                                color: 'hsl(var(--muted-foreground))',
                                marginBottom: '0.75rem',
                                lineHeight: 1.6,
                            }}
                        >
                            Mark your upcoming exams so Kadence can surface countdowns as they approach.
                        </p>
                        <ExamCountdownSection
                            initialData={examsData}
                            isLoading={false}
                        />
                    </div>
                </div>

            </div>
        </>
    )
}
