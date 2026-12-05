'use client'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/utilities/ui'
import React, { useState, useSyncExternalStore } from 'react'

import type { Theme } from './types'

import { useTheme } from '..'
import { themeLocalStorageKey } from './types'

// The stored preference lives in localStorage, which only exists in the browser.
// Reading it through useSyncExternalStore renders '' on the server and during
// hydration, then the stored value, without a setState call inside an effect.
const subscribeToStorage = (onChange: () => void) => {
  window.addEventListener('storage', onChange)
  return () => window.removeEventListener('storage', onChange)
}
const getStoredPreference = () => window.localStorage.getItem(themeLocalStorageKey) ?? 'auto'
const getServerPreference = () => ''

type Props = {
  triggerClassName?: string
}

export const ThemeSelector: React.FC<Props> = ({ triggerClassName }) => {
  const { setTheme } = useTheme()
  const storedValue = useSyncExternalStore(
    subscribeToStorage,
    getStoredPreference,
    getServerPreference,
  )
  // Set once the user picks a theme here; until then show the stored preference
  const [pickedValue, setValue] = useState<string | null>(null)
  const value = pickedValue ?? storedValue

  const onThemeChange = (themeToSet: Theme & 'auto') => {
    if (themeToSet === 'auto') {
      setTheme(null)
      setValue('auto')
    } else {
      setTheme(themeToSet)
      setValue(themeToSet)
    }
  }

  return (
    <Select onValueChange={onThemeChange} value={value}>
      <SelectTrigger
        aria-label="Select a theme"
        className={cn('w-auto gap-2 border-none bg-transparent pl-0 md:pl-3', triggerClassName)}
      >
        <SelectValue placeholder="Theme" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="auto">Auto</SelectItem>
        <SelectItem value="light">Light</SelectItem>
        <SelectItem value="dark">Dark</SelectItem>
      </SelectContent>
    </Select>
  )
}
