'use client'

import { useSyncExternalStore } from 'react'
import { roles } from '@/content/roles'
import type { RoleId } from '@/content/types'

/**
 * The chosen role lives in the address, for example /?role=fde, so a link opens the same view.
 * The page is built without a role. The browser reads it once the page is ready.
 */
const listeners = new Set<() => void>()

export function isRole(id: string | null): id is RoleId {
  return roles.some((role) => role.id === id)
}

function read(): RoleId | null {
  const id = new URLSearchParams(window.location.search).get('role')
  return isRole(id) ? id : null
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('popstate', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('popstate', listener)
  }
}

export function useRole(): RoleId | null {
  return useSyncExternalStore(subscribe, read, () => null)
}

export function chooseRole(id: RoleId | null) {
  const url = new URL(window.location.href)
  if (id) url.searchParams.set('role', id)
  else url.searchParams.delete('role')
  window.history.replaceState(null, '', url)
  listeners.forEach((listener) => listener())
}
