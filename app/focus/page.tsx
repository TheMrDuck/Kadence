import FocusTimer from '@/components/FocusTimer'

export default function FocusPage() {
    return (
        <div className="flex flex-col items-center justify-center min-h-[80vh]">
            <h1 className="text-4xl font-bold mb-8">Deep Work Session</h1>
            <FocusTimer />
        </div>
    )
}
