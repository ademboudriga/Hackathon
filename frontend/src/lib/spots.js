/**
 * spots.js — Spots de surf de référence et leur orientation.
 * -----------------------------------------------------------------------------
 * `orientationDeg` = cap « vers le large » du spot (0 = Nord, 90 = Est, …).
 * Cette orientation géométrique sert uniquement à estimer si le vent est
 * offshore (favorable) ou onshore (défavorable) dans `offshoreScore`.
 * Valeurs approximatives et documentées — aucune donnée de prévision ici.
 */
export const SURF_SPOTS = [
  { name: 'Biarritz', lat: 43.4832, lon: -1.5586, orientationDeg: 270 },
  { name: 'Hossegor', lat: 43.6640, lon: -1.4300, orientationDeg: 260 },
  { name: 'La Torche', lat: 47.8440, lon: -4.3450, orientationDeg: 225 },
  { name: 'Lacanau', lat: 45.0000, lon: -1.2000, orientationDeg: 270 }
];
