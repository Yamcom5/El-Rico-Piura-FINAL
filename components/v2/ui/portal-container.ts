'use client'

import { useEffect, useState } from 'react'

/**
 * Radix portals default to document.body, which sits OUTSIDE the .v2-scope wrapper —
 * every CSS var (--brand, --muted, etc.) would resolve to nothing in there. Portal into
 * #v2-root instead so portaled content (dialogs, dropdowns) stays inside the scoped subtree.
 */
export function useV2PortalContainer() {
  const [container, setContainer] = useState<HTMLElement | null>(null)
  useEffect(() => {
    setContainer(document.getElementById('v2-root'))
  }, [])
  return container
}
