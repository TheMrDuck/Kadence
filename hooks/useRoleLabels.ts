'use client'

import { useState, useEffect } from 'react'
import { getRoleLabels, type RoleLabels, type UserRole } from '@/lib/role-labels'

export function useRoleLabels(): RoleLabels & { role: UserRole; loading: boolean } {
  const [role, setRole] = useState<UserRole>('STUDENT')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchRole() {
      try {
        const res = await fetch('/api/settings')
        if (res.ok) {
          const data = await res.json()
          if (data.data?.role) {
            setRole(data.data.role as UserRole)
          }
        }
      } catch {
        // Default to STUDENT
      } finally {
        setLoading(false)
      }
    }

    fetchRole()
  }, [])

  return { ...getRoleLabels(role), role, loading }
}
