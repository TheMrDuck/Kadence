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
        <div className="notebook-two-page-grid pb-12">
            {/* ── LEFT PAGE (Verso): Chapter Overview & Upcoming Exams Markers ── */}
            <div className="notebook-page-verso space-y-6">
                {/* Journal Page Header */}
                <div className="journal-page-header">
                    <p className="type-overline mb-1">Chapter</p>
                    <h1 className="journal-page-date">Goals & Milestones</h1>
                    <p className="journal-page-entry-line">
                        Your objectives, chapter by chapter.
                    </p>
                </div>

                {/* Exam Countdown & Academic Deadlines */}
                <div className="note-card note-rose">
                    <div className="chapter-header mb-3">
                        <span className="chapter-number">§ Exams</span>
                        <span className="chapter-title text-base">
                            Chapter Markers & Deadlines
                        </span>
                    </div>
                    <p className="text-sm text-muted-foreground italic mb-3 leading-relaxed font-body">
                        Mark your upcoming exams and critical deadlines so Kadence can surface countdowns and reserve study blocks on your weekly spreads.
                    </p>
                    <ExamCountdownSection
                        initialData={examsData}
                        isLoading={false}
                    />
                </div>
            </div>

            {/* ── RIGHT PAGE (Recto): Active Goals Management & Roadmap ── */}
            <div className="notebook-page-recto space-y-6">
                <GoalManagement initialGoals={JSON.parse(JSON.stringify(goals))} />
            </div>
        </div>
    )
}
