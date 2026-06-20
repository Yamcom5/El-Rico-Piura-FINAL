'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Loader2, MapPin, TriangleAlert } from 'lucide-react'
import { loadGoogleMaps } from '@/lib/v2/google-maps-loader'
import { isDistrictCovered } from '@/lib/v2/coverage'
import { Input } from '@/components/v2/ui/input'
import { Button } from '@/components/v2/ui/button'

// Restaurant is in Santa Clara, Ate (Lima) — used only to bias the initial map view/search,
// not to restrict it. Actual coverage districts still need to be redefined (currently
// Piura/Castilla/26 de Octubre in lib/v2/coverage.ts, left over from before this was corrected).
const DEFAULT_CENTER = { lat: -12.0267, lng: -76.9183 }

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

// Google's Plus Codes look like "X4MF+6RP" — base-20 alphabet, no 0/1/I/O. They show up as the
// first segment of formatted_address for rooftop-imprecise points and are useless as a street.
const PLUS_CODE_RE = /^[23456789CFGHJMPQRVWX]{4,}\+[23456789CFGHJMPQRVWX]{2,}$/i

function parseLocation(
  components: google.maps.GeocoderAddressComponent[],
  formattedAddress: string | undefined,
  placeId: string | undefined,
  lat: number,
  lng: number,
): ResolvedLocation {
  const route = pickComponent(components, ['route'])
  const number = pickComponent(components, ['street_number'])
  // Google rarely returns route/street_number in Peru. Fall back to the first non-Plus-Code
  // segment of formatted_address (usually "Calle X 123") so something useful lands in the field —
  // the user can still edit it by hand.
  const addressSegments = formattedAddress?.split(',').map((part) => part.trim()) ?? []
  const street = route || addressSegments.find((segment) => segment && !PLUS_CODE_RE.test(segment)) || ''
  // Lima Metropolitana distritos are inconsistent in Google's data: usually `locality` IS the
  // distrito (e.g. "Ate"), but Google sometimes treats "Lima" itself as an umbrella locality and
  // puts the real distrito one level down as sublocality_level_1 instead. Only fall through to
  // sublocality when locality is that "Lima" umbrella — otherwise sublocality_level_1 is often
  // just a neighborhood/urbanización name, not the distrito, and would be wrong to prefer.
  const locality = pickComponent(components, ['locality'])
  const sublocality = pickComponent(components, ['sublocality_level_1'])
  const district =
    locality && locality.toLowerCase() !== 'lima'
      ? locality
      : sublocality || locality || pickComponent(components, ['administrative_area_level_2'])
  const city = pickComponent(components, ['administrative_area_level_2', 'locality'])

  return {
    street,
    number,
    district,
    city,
    formattedAddress: formattedAddress ?? '',
    googlePlaceId: placeId ?? '',
    latitude: lat,
    longitude: lng,
  }
}

/** Map + Places autocomplete to fill an address. Renders nothing if Google Maps fails to load —
 * the manual form in AddressManager is always present as the real fallback. */
export function AddressMapPicker({
  onResolved,
  showCoverageWarning = true,
}: {
  onResolved: (location: ResolvedLocation) => void
  /** Hide the delivery-coverage banner — irrelevant when picking the restaurant's own pickup locations. */
  showCoverageWarning?: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<google.maps.Map | null>(null)
  const markerRef = useRef<google.maps.Marker | null>(null)
  const pendingRef = useRef<ResolvedLocation | null>(null)

  const [available, setAvailable] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [hasSelection, setHasSelection] = useState(false)
  const [reverseGeocoding, setReverseGeocoding] = useState(false)
  const [districtWarning, setDistrictWarning] = useState(false)

  useEffect(() => {
    let cancelled = false

    loadGoogleMaps()
      .then((googleMaps) => {
        if (cancelled || !inputRef.current || !mapRef.current) return

        const map = new googleMaps.maps.Map(mapRef.current, {
          center: DEFAULT_CENTER,
          zoom: 13,
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: false,
        })
        mapInstanceRef.current = map

        const marker = new googleMaps.maps.Marker({ map, draggable: true, visible: false })
        markerRef.current = marker
        const geocoder = new googleMaps.maps.Geocoder()

        const applyResolved = (resolved: ResolvedLocation) => {
          pendingRef.current = resolved
          setHasSelection(true)
          setDistrictWarning(resolved.district ? !isDistrictCovered(resolved.district) : false)
        }

        marker.addListener('dragend', async () => {
          const position = marker.getPosition()
          if (!position) return

          setReverseGeocoding(true)
          try {
            const response = await geocoder.geocode({ location: position })
            const result = response.results[0]
            if (result) {
              applyResolved(
                parseLocation(result.address_components, result.formatted_address, result.place_id, position.lat(), position.lng()),
              )
            }
          } catch (error) {
            console.error('[address-map-picker] reverse geocode falló:', error)
          } finally {
            setReverseGeocoding(false)
          }
        })

        const autocomplete = new googleMaps.maps.places.Autocomplete(inputRef.current, {
          componentRestrictions: { country: 'pe' },
          fields: ['address_components', 'formatted_address', 'place_id', 'geometry'],
        })
        autocomplete.setBounds(
          new googleMaps.maps.LatLngBounds(
            { lat: DEFAULT_CENTER.lat - 0.3, lng: DEFAULT_CENTER.lng - 0.3 },
            { lat: DEFAULT_CENTER.lat + 0.3, lng: DEFAULT_CENTER.lng + 0.3 },
          ),
        )

        autocomplete.addListener('place_changed', () => {
          const place = autocomplete.getPlace()
          const location = place.geometry?.location
          if (!location || !place.address_components) return

          applyResolved(
            parseLocation(place.address_components, place.formatted_address, place.place_id, location.lat(), location.lng()),
          )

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

  if (loadError) {
    return (
      <p className="mb-4 rounded-[var(--radius-v2)] border border-dashed border-[var(--border-c)] p-3 text-xs text-[var(--muted)]">
        Mapa no disponible ({loadError}). Completa la dirección manualmente abajo.
      </p>
    )
  }

  return (
    <div className="mb-5 space-y-3 rounded-[var(--radius-v2)] border border-[var(--border-c)] bg-[var(--surface-2)] p-4">
      <div className="flex items-center gap-2">
        <MapPin className="h-4 w-4 text-[var(--brand)]" />
        <p className="text-sm font-bold text-[var(--ink)]">Buscar en el mapa</p>
      </div>
      <Input
        ref={inputRef}
        placeholder={available ? 'Busca tu dirección…' : 'Cargando mapa…'}
        disabled={!available}
        aria-label="Buscar dirección en el mapa"
      />
      <div className="h-48 w-full overflow-hidden rounded-[var(--radius-v2)] bg-[var(--border-c)]/40 sm:h-56">
        <div ref={mapRef} className="h-full w-full" />
      </div>
      {showCoverageWarning && districtWarning && (
        <p className="flex items-center gap-2 text-xs font-bold text-[var(--status-pending)]">
          <TriangleAlert className="h-4 w-4 shrink-0" />
          Esta zona podría estar fuera de nuestra cobertura de delivery. Igual podés guardarla, revisa
          los campos abajo.
        </p>
      )}
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="w-full"
        disabled={!hasSelection || reverseGeocoding}
        onClick={() => {
          if (pendingRef.current) onResolved(pendingRef.current)
        }}
      >
        {reverseGeocoding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
        {reverseGeocoding ? 'Buscando dirección…' : 'Confirmar ubicación'}
      </Button>
      <p className="text-xs text-[var(--muted)]">
        Si el pin no queda exacto, arrástralo — actualizamos la dirección automáticamente. Igual podés
        ajustar los campos de abajo a mano si falta algo.
      </p>
    </div>
  )
}
