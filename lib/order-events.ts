type SupabaseLike = {
  from: (table: string) => {
    insert: (
      values: Record<string, unknown> | Record<string, unknown>[],
    ) => PromiseLike<{ error: unknown }>
  }
}

interface AuditEventInput {
  action: string
  actorId?: string | null
  entityType: string
  entityId?: string | null
  metadata?: Record<string, unknown>
}

interface NotificationInput {
  userId: string
  title: string
  message: string
  entityType?: string
  entityId?: string
}

export async function recordAuditEvent(
  supabase: SupabaseLike,
  { action, actorId, entityType, entityId, metadata }: AuditEventInput,
) {
  const { error } = await supabase.from('audit_logs').insert({
    action,
    user_id: actorId ?? null,
    entity_type: entityType,
    entity_id: entityId ?? null,
    changes: metadata ?? {},
  })

  if (error) {
    console.warn('Audit event was not recorded:', error)
  }
}

export async function createUserNotification(
  supabase: SupabaseLike,
  { userId, title, message, entityType, entityId }: NotificationInput,
) {
  const { error } = await supabase.from('notifications').insert({
    user_id: userId,
    title,
    message,
    entity_type: entityType ?? null,
    entity_id: entityId ?? null,
    read_at: null,
  })

  if (error) {
    console.warn('User notification was not created:', error)
  }
}
