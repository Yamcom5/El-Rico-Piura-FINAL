import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getCustomerAddressesV2 } from '@/lib/v2/addresses'
import { AddressManager } from '@/components/v2/address-manager'

export default async function V2ProfileAddressesPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?redirectTo=/profile/addresses')

  const addresses = await getCustomerAddressesV2(supabase, user.id)

  return <AddressManager userId={user.id} initial={addresses} />
}
