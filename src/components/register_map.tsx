import { useEffect, useRef } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

interface MapComponentProps {
  lat: number | null
  lng: number | null
  onMapClick: (lat: number, lng: number) => void
}

export default function RegisterMap({ lat, lng, onMapClick }: MapComponentProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return

    const map = L.map(mapRef.current, {
      center: [lat ?? 14.4974, lng ?? -14.4524], // Dakar par défaut (au lieu de Paris)
      zoom: 13,
      zoomControl: true,
      scrollWheelZoom: true,
    })

    // OpenStreetMap standard — aucune clé API
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      subdomains: "abc",
      maxZoom: 19,
    }).addTo(map)

    map.on("click", (e: L.LeafletMouseEvent) => {
      onMapClick(e.latlng.lat, e.latlng.lng)
    })

    mapInstanceRef.current = map

    return () => {
      map.remove()
      mapInstanceRef.current = null
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!mapInstanceRef.current) return

    if (markerRef.current) {
      markerRef.current.remove()
      markerRef.current = null
    }

    if (lat !== null && lng !== null) {
      const marker = L.marker([lat, lng], {
        icon: L.divIcon({
          className: "custom-marker",
          html: `
            <div style="
              width: 32px;
              height: 32px;
              background: linear-gradient(180deg, #FFE26B 0%, #F5C518 100%);
              border: 3px solid #B88800;
              border-radius: 50% 50% 50% 0;
              transform: rotate(-45deg);
              box-shadow: 0 2px 8px rgba(0,0,0,0.3);
              display: flex;
              align-items: center;
              justify-content: center;
            ">
              <div style="
                width: 10px;
                height: 10px;
                background: white;
                border-radius: 50%;
                transform: rotate(45deg);
              "></div>
            </div>
          `,
          iconSize: [32, 32],
          iconAnchor: [16, 32],
        }),
      }).addTo(mapInstanceRef.current)

      marker
        .bindPopup(
          `
          <div style="font-family: Inter, sans-serif; font-size: 12px;">
            <strong>Position sélectionnée</strong><br/>
            <span style="font-family: monospace;">${lat.toFixed(6)}, ${lng.toFixed(6)}</span>
          </div>
        `,
        )
        .openPopup()

      markerRef.current = marker
      mapInstanceRef.current.panTo([lat, lng])
    }
  }, [lat, lng])

  return (
    <div
      ref={mapRef}
      className="h-[300px] rounded-lg overflow-hidden border border-ink-200"
      style={{ zIndex: 0 }}
    />
  )
}