// Area name only. Coordinates go to BigDataCloud's free client-side endpoint (its fair-use policy requires
// browser calls with the device's current location) and are never stored or sent to Firebase.
export async function currentArea(): Promise<string> {
  const pos = await new Promise<GeolocationPosition>((ok, fail) =>
    navigator.geolocation.getCurrentPosition(ok, fail, { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 }),
  )
  const u = new URL('https://api.bigdatacloud.net/data/reverse-geocode-client')
  u.searchParams.set('latitude', String(pos.coords.latitude))
  u.searchParams.set('longitude', String(pos.coords.longitude))
  u.searchParams.set('localityLanguage', 'en')
  const res = await fetch(u)
  if (!res.ok) throw new Error(`reverse geocode ${res.status}`)
  const j = (await res.json()) as { locality?: string; city?: string }
  const area = (j.locality || j.city || '').trim().slice(0, 40)
  if (!area) throw new Error('no area')
  return area
}
