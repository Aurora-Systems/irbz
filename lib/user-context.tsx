'use client'

import { createContext, useContext } from 'react'
import type { Profile } from '@/lib/types'

interface UserContextValue {
  user: Profile
  isAdmin: boolean
}

const UserContext = createContext<UserContextValue | null>(null)

export function UserProvider({ user, children }: { user: Profile; children: React.ReactNode }) {
  return (
    <UserContext.Provider value={{ user, isAdmin: user.role === 'admin' }}>
      {children}
    </UserContext.Provider>
  )
}

export function useUser() {
  const ctx = useContext(UserContext)
  if (!ctx) throw new Error('useUser must be used within UserProvider')
  return ctx
}
