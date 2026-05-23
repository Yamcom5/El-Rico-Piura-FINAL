import Link from 'next/link'
import { Clock, MapPin, Phone } from 'lucide-react'

export function Footer() {
  return (
    <footer className="border-t bg-card/90 text-sm text-muted-foreground backdrop-blur">
      <div className="page-shell py-10">
        <div className="grid gap-8 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="space-y-4">
            <Link href="/shop" className="inline-flex items-center gap-3">
              <span className="brand-mark">RP</span>
              <span className="text-lg font-black text-foreground">El Rico Piura</span>
            </Link>
            <p className="max-w-sm leading-relaxed">
              Cocina peruana con caracter piurano, platos frescos y pedidos listos para disfrutar en casa.
            </p>
          </div>

          <div>
            <h3 className="mb-4 font-semibold text-foreground">Atencion</h3>
            <ul className="space-y-3">
              <li className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                Lun - Dom, 11:00 am - 10:00 pm
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                Delivery en Piura
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-primary" />
                Pedidos online
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 font-semibold text-foreground">Enlaces</h3>
            <ul className="space-y-3">
              <li>
                <Link href="/shop" className="transition hover:text-foreground">Catalogo</Link>
              </li>
              <li>
                <Link href="/cart" className="transition hover:text-foreground">Carrito</Link>
              </li>
              <li>
                <Link href="/orders" className="transition hover:text-foreground">Mis pedidos</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t pt-6 text-center text-xs">
          <p>© 2026 El Rico Piura. Todos los derechos reservados.</p>
        </div>
      </div>
    </footer>
  )
}
