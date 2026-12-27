'use client'

import { createContext, useContext, useEffect, useState } from 'react'

type ThemeCtx = { isDark: boolean; toggle: () => void }
export const ThemeContext = createContext<ThemeCtx>({ isDark: false, toggle: () => {} })

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false)

  useEffect(() => {
    setIsDark(localStorage.getItem('familiar-dark') === 'true')
  }, [])

  function toggle() {
    setIsDark(prev => {
      localStorage.setItem('familiar-dark', String(!prev))
      return !prev
    })
  }

  return (
    <ThemeContext.Provider value={{ isDark, toggle }}>
      <div className={isDark ? 'dark' : ''} style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        {children}
      </div>
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}
