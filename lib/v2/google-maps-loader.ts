'use client'

declare global {
  interface Window {
    google?: typeof google
    __v2GoogleMapsCallback?: () => void
  }
}

let mapsPromise: Promise<typeof google> | null = null

/** Loads the Google Maps JS API (Maps + Places) once and shares the result across all callers. */
export function loadGoogleMaps(): Promise<typeof google> {
  if (mapsPromise) return mapsPromise

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
  if (!apiKey) {
    return Promise.reject(new Error('NEXT_PUBLIC_GOOGLE_MAPS_API_KEY no está configurada.'))
  }

  if (window.google?.maps) {
    mapsPromise = Promise.resolve(window.google)
    return mapsPromise
  }

  mapsPromise = new Promise<typeof google>((resolve, reject) => {
    window.__v2GoogleMapsCallback = () => {
      if (window.google?.maps) resolve(window.google)
      else reject(new Error('Google Maps no se pudo inicializar.'))
    }

    const script = document.createElement('script')
    const params = new URLSearchParams({
      key: apiKey,
      libraries: 'places',
      callback: '__v2GoogleMapsCallback',
      loading: 'async',
    })
    script.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`
    script.async = true
    script.onerror = () => reject(new Error('No se pudo cargar Google Maps.'))
    document.head.appendChild(script)
  }).catch((error) => {
    mapsPromise = null
    throw error
  })

  return mapsPromise
}
