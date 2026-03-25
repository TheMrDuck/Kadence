import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

interface TimezoneContextType {
    timezone: string
    setTimezone: (tz: string) => void
    isAuto: boolean
}

const TimezoneContext = createContext<TimezoneContextType>({
    timezone: '',
    setTimezone: () => {},
    isAuto: true,
})

export function TimezoneProvider({ children }: { children: ReactNode }) {
    const [timezone, setTimezoneState] = useState('')

    useEffect(() => {
        const saved = localStorage.getItem('userTimezone')
        if (saved) {
            setTimezoneState(saved)
        }
    }, [])

    const setTimezone = (tz: string) => {
        setTimezoneState(tz)
        localStorage.setItem('userTimezone', tz)
    }

    return (
        <TimezoneContext.Provider value={{ 
            timezone, 
            setTimezone,
            isAuto: !timezone 
        }}>
            {children}
        </TimezoneContext.Provider>
    )
}

export function useTimezone() {
    const context = useContext(TimezoneContext)
    
    // Fallback to device timezone if not set
    if (!context.timezone) {
        const deviceTz = Intl.DateTimeFormat().resolvedOptions().timeZone
        return { ...context, timezone: deviceTz }
    }
    
    return context
}