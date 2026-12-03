export function resolvePhase2Scope(mode: 'window' | 'full', allowFull: boolean, now = new Date()) {
  if (mode === 'full' && !allowFull) return null
  return {
    full: mode === 'full',
    from: new Date(now.getTime() - 30 * 86_400_000).toISOString(),
    through: now.toISOString(),
  }
}
