import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, TriangleAlert } from 'lucide-react';
import { SURF_SPOTS } from '../../lib/spots';

/**
 * SpotsMap — carte des spots (Leaflet / OpenStreetMap).
 * Ce composant est chargé à la demande (React.lazy) : Leaflet n'est téléchargé
 * que lorsque l'utilisateur affiche la carte. Les marqueurs ne sont placés que
 * sur les spots dont les coordonnées sont connues (aucune position inventée).
 * Une alternative textuelle sous forme de tableau est toujours affichée.
 */
export default function SpotsMap({ sessions }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const [status, setStatus] = useState('loading'); // loading | ready | error

  // Agrégation des sessions par spot (nom → nombre de sessions).
  const counts = useMemo(() => {
    const map = new Map();
    (sessions || []).forEach((s) => {
      const name = s.spot || s.environment?.spot;
      if (!name) return;
      map.set(name, (map.get(name) || 0) + 1);
    });
    return map;
  }, [sessions]);

  useEffect(() => {
    if (!containerRef.current) return undefined;
    let map;
    try {
      map = L.map(containerRef.current, { scrollWheelZoom: false }).setView([43.6, -1.6], 8);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
        maxZoom: 18
      }).addTo(map);

      SURF_SPOTS.forEach((spot) => {
        const count = counts.get(spot.name) || 0;
        const marker = L.circleMarker([spot.lat, spot.lon], {
          radius: 8 + Math.min(count, 10),
          color: '#0b6bcb',
          fillColor: count > 0 ? '#0b6bcb' : '#94a3b8',
          fillOpacity: 0.7,
          weight: 2
        }).addTo(map);
        marker.bindPopup(`<strong>${spot.name}</strong><br>${count} session${count > 1 ? 's' : ''}`);
      });

      mapRef.current = map;
      setStatus('ready');
    } catch {
      setStatus('error');
    }
    return () => {
      if (map) map.remove();
      mapRef.current = null;
    };
  }, [counts]);

  const rows = SURF_SPOTS.map((s) => ({ name: s.name, count: counts.get(s.name) || 0 }));
  const known = new Set(SURF_SPOTS.map((s) => s.name));
  // Spots enregistrés hors liste connue (pas de coordonnées → tableau uniquement).
  const unknown = [...counts.keys()].filter((n) => !known.has(n)).map((n) => ({ name: n, count: counts.get(n) }));

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center gap-2 border-b border-slate-200 p-4 dark:border-slate-700">
        <MapPin className="h-4 w-4 text-deca-blue" aria-hidden="true" />
        <h3 className="font-semibold">Sessions par spot</h3>
      </div>

      {status === 'error' ? (
        <p className="flex items-center gap-2 p-4 text-sm text-amber-700 dark:text-amber-300">
          <TriangleAlert className="h-4 w-4" aria-hidden="true" /> La carte n'a pas pu être chargée. Le tableau ci-dessous reste disponible.
        </p>
      ) : (
        <div
          ref={containerRef}
          role="img"
          aria-label="Carte des spots de surf (Biarritz, Hossegor, La Torche, Lacanau). Le détail est fourni dans le tableau ci-dessous."
          className="h-72 w-full bg-slate-100 dark:bg-slate-800"
        />
      )}

      <div className="overflow-x-auto p-4">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Nombre de sessions enregistrées par spot</caption>
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700">
              <th scope="col" className="py-2 pr-4 font-semibold">Spot</th>
              <th scope="col" className="py-2 font-semibold">Sessions</th>
            </tr>
          </thead>
          <tbody>
            {[...rows, ...unknown].map((r) => (
              <tr key={r.name} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                <th scope="row" className="py-2 pr-4 font-normal">{r.name}</th>
                <td className="py-2">{r.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
