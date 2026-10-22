import GoalManagement from '@/components/goals/GoalManagement'
import { getGoals } from '@/lib/services/goals'
import { getExamsWithCountdown } from '@/lib/data'
import { getUserIdFromCookies } from '@/lib/auth'
import { redirect } from 'next/navigation'
import ExamCountdownSection from '@/components/ExamCountdownSection'
import NotebookFolio from '@/components/NotebookFolio'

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
        <NotebookFolio>
            {/* ── Journal Page Header ── */}
            <div className="journal-page-header">
                <p className="type-overline mb-1">Chapter</p>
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
                    <div className="note-card note-rose">
                        <div className="chapter-header mb-3">
                            <span className="chapter-number">§ Exams</span>
                            <span className="chapter-title text-base">
                                Chapter Markers
                            </span>
                        </div>
                        <p className="text-sm text-muted-foreground italic mb-3 leading-relaxed font-body">
                            Mark your upcoming exams so Kadence can surface countdowns as they approach.
                        </p>
                        <ExamCountdownSection
                            initialData={examsData}
                            isLoading={false}
                        />
                    </div>
                </div>

            </div>
        </NotebookFolio>
    )
}
