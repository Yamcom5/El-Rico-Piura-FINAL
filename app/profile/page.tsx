import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ProfileForm } from '@/components/v2/profile-form'

export default async function V2ProfilePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?redirectTo=/profile')

  const { data } = await supabase
    .from('profiles')
    .select('first_name, last_name, phone')
    .eq('id', user.id)
    .single()

  return (
    <ProfileForm
      userId={user.id}
      email={user.email ?? ''}
      initial={{
        first_name: data?.first_name ?? '',
        last_name: data?.last_name ?? '',
        phone: data?.phone ?? '',
      }}
    />
  )
}
