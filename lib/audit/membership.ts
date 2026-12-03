const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i

export function isAuditMember(userId: string, configuredIds: string | undefined) {
  const ids = configuredIds?.split(',').map((id) => id.trim().toLowerCase())
  return !!ids?.length && ids.every((id) => uuidPattern.test(id)) && ids.includes(userId.toLowerCase())
}
