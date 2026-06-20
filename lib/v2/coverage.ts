/**
 * Mirrors the district allowlist enforced server-side by the `create_checkout_order` RPC
 * (supabase/migrations/202606190003_fix_checkout_repeated_product_extras.sql). Keep both in sync —
 * this only gives the client an early warning, the RPC is the actual source of truth.
 */
export const COVERED_DISTRICTS = ['piura', 'castilla', 'veintiseis de octubre', '26 de octubre']

export function isDistrictCovered(district: string): boolean {
  return COVERED_DISTRICTS.includes(district.trim().toLowerCase())
}
