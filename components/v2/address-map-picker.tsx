'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, MapPin, TriangleAlert } from 'lucide-react'
import { loadGoogleMaps } from '@/lib/v2/google-maps-loader'
import { isDistrictCovered } from '@/lib/v2/coverage'
import { Input } from '@/components/v2/ui/input'
import { Button } from '@/components/v2/ui/button'

const PIURA_CENTER = { lat: -5.1945, lng: -80.6328 }

export type ResolvedLocation = {
  street: string
  number: string
  district: string
  city: string
  formattedAddress: string
  googlePlaceId: string
  latitude: number
  longitude: number
}

function pickComponent(components: google.maps.GeocoderAddressComponent[], types: string[]) {
  for (const type of types) {
    const match = components.find((component) => component.types.includes(type))
    if (match) return match.long_name
  }
  return ''
}

/** Map + Places autocomplete to fill an address. Renders nothing if Google Maps fails to load —
 * the manual form in AddressManager is always present as the real fallback. */
export function AddressMapPicker({ onResolved }: { onResolved: (location: ResolvedLocation) => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<google.maps.Map | null>(null)
  const markerRef = useRef<google.maps.Marker | null>(null)
  const pendingRef = useRef<ResolvedLocation | null>(null)

  const [available, setAvailable] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [hasSelection, setHasSelection] = useState(false)
  const [districtWarning, setDistrictWarning] = useState(false)

  useEffect(() => {
    let cancelled = false

    loadGoogleMaps()
      .then((googleMaps) => {
        if (cancelled || !inputRef.current || !mapRef.current) return

        const map = new googleMaps.maps.Map(mapRef.current, {
          center: PIURA_CENTER,
          zoom: 13,
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: false,
        })
        mapInstanceRef.current = map

        const marker = new googleMaps.maps.Marker({ map, draggable: true, visible: false })
        markerRef.current = marker

        const applyPosition = (lat: number, lng: number) => {
          if (pendingRef.current) {
            pendingRef.current = { ...pendingRef.current, latitude: lat, longitude: lng }
          }
        }

        marker.addListener('dragend', () => {
          const position = marker.getPosition()
          if (position) applyPosition(position.lat(), position.lng())
        })

        const autocomplete = new googleMaps.maps.places.Autocomplete(inputRef.current, {
          componentRestrictions: { country: 'pe' },
          fields: ['address_components', 'formatted_address', 'place_id', 'geometry'],
        })
        autocomplete.setBounds(
          new googleMaps.maps.LatLngBounds(
            { lat: PIURA_CENTER.lat - 0.2, lng: PIURA_CENTER.lng - 0.2 },
            { lat: PIURA_CENTER.lat + 0.2, lng: PIURA_CENTER.lng + 0.2 },
          ),
        )

        autocomplete.addListener('place_changed', () => {
          const place = autocomplete.getPlace()
          const location = place.geometry?.location
          if (!location || !place.address_components) return

          const components = place.address_components
          const street = pickComponent(components, ['route'])
          const number = pickComponent(components, ['street_number'])
          const district = pickComponent(components, [
            'sublocality_level_1',
            'administrative_area_level_2',
            'locality',
          ])
          const city = pickComponent(components, ['locality', 'administrative_area_level_2']) || 'Piura'

          const resolved: ResolvedLocation = {
            street,
            number,
            district,
            city,
            formattedAddress: place.formatted_address ?? '',
            googlePlaceId: place.place_id ?? '',
            latitude: location.lat(),
            longitude: location.lng(),
          }
          pendingRef.current = resolved
          setHasSelection(true)
          setDistrictWarning(district ? !isDistrictCovered(district) : false)

          map.panTo(location)
          map.setZoom(16)
          marker.setPosition(location)
          marker.setVisible(true)
        })

        setAvailable(true)
      })
      .catch((error) => {
        console.error('[address-map-picker] no se pudo inicializar Google Maps:', error)
        if (!cancelled) setLoadError(error instanceof Error ? error.message : 'Error desconocido.')
      })

    return () => {
      cancelled = true
    }
  }, [])

  if (!available) {
    if (loadError) {
      return (
        <p className="mb-4 rounded-[var(--radius-v2)] border border-dashed border-[var(--border-c)] p-3 text-xs text-[var(--muted)]">
          Mapa no disponible ({loadError}). Completa la dirección manualmente abajo.
        </p>
      )
    }
    return null
  }

  return (
    <div className="mb-5 space-y-3 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-[var(--surface-2)] p-4">
      <div className="flex items-center gap-2">
        <MapPin className="h-4 w-4 text-[var(--brand)]" />
        <p className="text-sm font-bold text-[var(--ink)]">Buscar en el mapa</p>
      </div>
      <Input ref={inputRef} placeholder="Busca tu dirección…" aria-label="Buscar dirección en el mapa" />
      <div ref={mapRef} className="h-48 w-full rounded-[var(--radius-v2)] sm:h-56" />
      {districtWarning && (
        <p className="flex items-center gap-2 text-xs font-bold text-[var(--status-pending)]">
          <TriangleAlert className="h-4 w-4 shrink-0" />
          Esta zona podría estar fuera de nuestra cobertura de delivery (Piura, Castilla, Veintiséis de
          Octubre). Igual podés guardarla, revisa los campos abajo.
        </p>
      )}
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="w-full"
        disabled={!hasSelection}
        onClick={() => {
          if (pendingRef.current) onResolved(pendingRef.current)
        }}
      >
        <Check className="h-4 w-4" />
        Confirmar ubicación
      </Button>
      <p className="text-xs text-[var(--muted)]">
        Si el pin no queda exacto, arrástralo — luego ajusta los campos de abajo a mano si falta algo.
      </p>
    </div>
  )
}
