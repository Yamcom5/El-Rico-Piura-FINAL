import Link from 'next/link'
import { Clock, MapPin, Phone } from 'lucide-react'

export function Footer() {
  return (
    <footer className="border-t border-[#b7ddd7]/55 bg-[#092f2d] text-sm text-[#d5f1ed]">
      <div className="page-shell py-10 sm:py-12">
        <div className="grid gap-8 md:grid-cols-[1.35fr_1fr_1fr]">
          <div className="space-y-4">
            <Link href="/menu" className="inline-flex items-center gap-3">
              <span className="brand-mark">RP</span>
              <span>
                <span className="block text-lg font-black text-white">El Rico Piura</span>
                <span className="text-xs font-black uppercase tracking-[0.2em] text-[#7fd7cc]">
                  Cevicheria costera
                </span>
              </span>
            </Link>
            <p className="max-w-md font-semibold leading-relaxed text-[#c7e6e2]">
              Ceviches, mariscos y sabores piuranos con frescura marina, pedidos online y delivery local.
            </p>
            <div className="flex flex-wrap gap-2">
              {['Ceviche', 'Mariscos', 'Piura', 'Delivery'].map((item) => (
                <span key={item} className="rounded-full border border-white/10 bg-white/[0.08] px-3 py-1 text-xs font-black text-white">
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-4 font-black text-white">Atencion</h3>
            <ul className="space-y-3 font-semibold">
              <li className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#ffe35c]" />
                Lun - Dom, 11:00 am - 10:00 pm
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#ffe35c]" />
                Delivery en Piura
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-[#ffe35c]" />
                Pedidos online
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 font-black text-white">Enlaces</h3>
            <ul className="space-y-3 font-semibold">
              <li>
                <Link href="/menu" className="transition hover:text-white">Menu costero</Link>
              </li>
              <li>
                <Link href="/shop" className="transition hover:text-white">Shop</Link>
              </li>
              <li>
                <Link href="/cart" className="transition hover:text-white">Carrito</Link>
              </li>
              <li>
                <Link href="/orders" className="transition hover:text-white">Mis pedidos</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-white/10 pt-6 text-center text-xs font-semibold text-[#a9d7d2]">
          <p>© 2026 El Rico Piura. Frescura marina y pedidos online.</p>
        </div>
      </div>
    </footer>
  )
}
