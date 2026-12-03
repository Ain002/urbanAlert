import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface Coordonnees {
  latitude: number;
  longitude: number;
}

export interface CarteProblemeCallbacks {
  onErreurPosition: (message: string | null) => void;
  onErreurTrajet: (message: string | null) => void;
  onChargementTrajet: (chargement: boolean) => void;
}

export interface CarteProbleme {
  obtenirPositionActuelle: () => void;
  detruire: () => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function extraireCoordonneesTrajet(route: unknown): [number, number][] | null {
  if (!isRecord(route) || !isRecord(route.geometry)) {
    return null;
  }

  const coordinates = route.geometry.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length < 2) {
    return null;
  }

  const positions: [number, number][] = [];
  for (const coordinate of coordinates) {
    if (
      !Array.isArray(coordinate)
      || typeof coordinate[0] !== 'number'
      || !Number.isFinite(coordinate[0])
      || typeof coordinate[1] !== 'number'
      || !Number.isFinite(coordinate[1])
    ) {
      return null;
    }

    positions.push([coordinate[0], coordinate[1]]);
  }

  return positions;
}

export function creerCarteProbleme(
  container: HTMLElement,
  localisation: Coordonnees,
  callbacks: CarteProblemeCallbacks,
): CarteProbleme | null {
  const { latitude, longitude } = localisation;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    callbacks.onErreurPosition('La position du problème est invalide.');
    return null;
  }

  const map = L.map(container).setView([latitude, longitude], 15);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  }).addTo(map);

  const markerProbleme = L.circleMarker([latitude, longitude], {
    color: '#b42318',
    fillColor: '#dc362e',
    fillOpacity: 1,
    radius: 9,
  })
    .addTo(map)
    .bindTooltip('Lieu du problème', { permanent: true, direction: 'top' });

  let markerPositionActuelle: L.CircleMarker | null = null;
  let trajetRoutier: L.Polyline | null = null;
  let requeteTrajet: AbortController | null = null;
  let detruite = false;

  function ajusterCarte(): void {
    if (markerPositionActuelle) {
      const depart = markerPositionActuelle.getLatLng();
      const destination = markerProbleme.getLatLng();
      if (depart.distanceTo(destination) > 30) {
        const bounds = trajetRoutier?.getBounds() ?? L.latLngBounds([depart, destination]);
        map.fitBounds(bounds.pad(0.2), { maxZoom: 16 });
        return;
      }
    }

    map.setView(markerProbleme.getLatLng(), 15);
  }

  async function tracerTrajetRoutier(): Promise<void> {
    if (!markerPositionActuelle) {
      return;
    }

    requeteTrajet?.abort();
    const controleur = new AbortController();
    requeteTrajet = controleur;
    callbacks.onChargementTrajet(true);
    callbacks.onErreurTrajet(null);

    const depart = markerPositionActuelle.getLatLng();
    const arrivee = markerProbleme.getLatLng();
    const url = new URL(
      `https://router.project-osrm.org/route/v1/driving/${depart.lng},${depart.lat};${arrivee.lng},${arrivee.lat}`,
    );
    url.searchParams.set('overview', 'full');
    url.searchParams.set('geometries', 'geojson');
    url.searchParams.set('steps', 'false');

    try {
      const response = await fetch(url, { signal: controleur.signal });
      if (!response.ok) {
        throw new Error(`Le service OSRM a répondu avec le statut ${response.status}.`);
      }

      const resultat: unknown = await response.json();
      if (!isRecord(resultat) || typeof resultat.code !== 'string') {
        throw new Error('La réponse du service OSRM est invalide.');
      }
      if (resultat.code !== 'Ok' || !Array.isArray(resultat.routes)) {
        throw new Error(
          resultat.code === 'NoRoute'
            ? 'Aucun trajet routier n’a été trouvé entre ces deux points.'
            : `Le service OSRM n’a pas pu calculer le trajet (${resultat.code}).`,
        );
      }

      const positions = extraireCoordonneesTrajet(resultat.routes[0]);
      if (!positions) {
        throw new Error('La géométrie du trajet reçue du service OSRM est invalide.');
      }

      trajetRoutier?.remove();
      trajetRoutier = L.polyline(
        positions.map(([longitude, latitude]) => [latitude, longitude]),
        { color: '#174ea6', opacity: 0.85, weight: 5 },
      ).addTo(map);
      ajusterCarte();
    } catch (cause: unknown) {
      if (cause instanceof DOMException && cause.name === 'AbortError') {
        return;
      }

      console.error('Erreur de calcul du trajet OSRM :', cause);
      callbacks.onErreurTrajet(
        cause instanceof Error
          ? cause.message
          : 'Impossible de récupérer le trajet routier.',
      );
    } finally {
      if (requeteTrajet === controleur) {
        requeteTrajet = null;
        callbacks.onChargementTrajet(false);
      }
    }
  }

  function afficherPositionActuelle(position: GeolocationPosition): void {
    if (detruite) {
      return;
    }

    markerPositionActuelle?.remove();
    markerPositionActuelle = L.circleMarker(
      [position.coords.latitude, position.coords.longitude],
      {
        color: '#174ea6',
        fillColor: '#4285f4',
        fillOpacity: 1,
        radius: 9,
      },
    )
      .addTo(map)
      .bindTooltip('Position actuelle', { permanent: true, direction: 'top' });

    callbacks.onErreurPosition(null);
    ajusterCarte();
    void tracerTrajetRoutier();
  }

  function obtenirPositionActuelle(): void {
    if (!navigator.geolocation) {
      callbacks.onErreurPosition('La géolocalisation n’est pas disponible sur cet appareil.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      afficherPositionActuelle,
      (cause) => {
        if (detruite) {
          return;
        }

        console.error('Erreur de géolocalisation :', cause);
        callbacks.onErreurPosition(
          cause.code === cause.PERMISSION_DENIED
            ? 'Autorisez l’accès à votre position pour afficher le point de départ.'
            : 'Impossible de déterminer votre position actuelle.',
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  return {
    obtenirPositionActuelle,
    detruire: () => {
      detruite = true;
      const requeteEnCours = requeteTrajet;
      requeteTrajet = null;
      requeteEnCours?.abort();
      map.remove();
    },
  };
}
