'use client'

import UniversalFocusTimer from '@/components/UniversalFocusTimer'
import { usePathname } from 'next/navigation'
import { useFocusTimer } from '@/hooks/useFocusTimer'

export default function FocusTimerWrapper() {
  const timer = useFocusTimer()
  const pathname = usePathname()
  const isOnFocusPage = pathname === '/focus'

  if (!timer.session) return null
  if (isOnFocusPage) return null

  return <UniversalFocusTimer onClose={() => timer.reset()} />
}
