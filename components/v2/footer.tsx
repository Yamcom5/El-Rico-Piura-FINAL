import Link from 'next/link'
import { Clock, MapPin } from 'lucide-react'

export function Footer() {
  return (
    <footer className="border-t border-[var(--border-c)] bg-[var(--brand-deep)] text-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-[1.3fr_1fr_1fr]">
          <div className="space-y-3">
            <p className="font-display text-lg font-extrabold tracking-wide">EL RICO PIURA</p>
            <p className="max-w-sm text-sm text-white/75">
              Cocina piurana auténtica, pedida en línea y entregada fresca a tu puerta.
            </p>
          </div>

          <div>
            <p className="font-display mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
              Atención
            </p>
            <ul className="space-y-2 text-sm text-white/85">
              <li className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[var(--accent)]" />
                Lun – Dom, 11:00 am – 10:00 pm
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[var(--accent)]" />
                Delivery en Piura
              </li>
            </ul>
          </div>

          <div>
            <p className="font-display mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
              Enlaces
            </p>
            <ul className="space-y-2 text-sm text-white/85">
              <li>
                <Link href="/v2/menu" className="transition hover:text-white">
                  Menú
                </Link>
              </li>
              <li>
                <Link href="/v2/cart" className="transition hover:text-white">
                  Carrito
                </Link>
              </li>
              <li>
                <Link href="/v2/orders" className="transition hover:text-white">
                  Mis pedidos
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-white/10 pt-6 text-center text-xs text-white/60">
          © 2026 El Rico Piura.
        </div>
      </div>
    </footer>
  )
}
