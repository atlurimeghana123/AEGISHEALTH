export interface Coordinates {
  lat: number;
  lng: number;
}

export interface RealHospital {
  id: string;
  name: string;
  lat: number;
  lng: number;
  address?: string;
  phone?: string;
  website?: string;
  source: 'OPENSTREETMAP';
}

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';

export async function findNearbyHospitals(
  location: Coordinates,
  radiusKm = 10
): Promise<RealHospital[]> {
  const radiusMeters = radiusKm * 1000;

  const query = `
    [out:json][timeout:20];

    (
      node["amenity"="hospital"](around:${radiusMeters},${location.lat},${location.lng});
      way["amenity"="hospital"](around:${radiusMeters},${location.lat},${location.lng});
      relation["amenity"="hospital"](around:${radiusMeters},${location.lat},${location.lng});
    );

    out center tags;
  `;

  const response = await fetch(
    `${OVERPASS_URL}?data=${encodeURIComponent(query)}`
  );

  if (!response.ok) {
    throw new Error('Unable to find nearby hospitals.');
  }

  const data = await response.json();

  return data.elements
    .map((item: any): RealHospital | null => {
      const lat = item.lat ?? item.center?.lat;
      const lng = item.lon ?? item.center?.lon;

      if (!lat || !lng) {
        return null;
      }

      const tags = item.tags ?? {};

      return {
        id: `osm-${item.type}-${item.id}`,
        name: tags.name || 'Unnamed Hospital',
        lat: Number(lat),
        lng: Number(lng),
        address: [
          tags['addr:housenumber'],
          tags['addr:street'],
          tags['addr:city'],
          tags['addr:state'],
        ]
          .filter(Boolean)
          .join(', '),
        phone: tags.phone,
        website: tags.website,
        source: 'OPENSTREETMAP',
      };
    })
    .filter(Boolean) as RealHospital[];
}

export async function searchLocation(
  searchText: string
): Promise<Coordinates | null> {
  const url =
    `https://nominatim.openstreetmap.org/search` +
    `?format=json` +
    `&limit=1` +
    `&q=${encodeURIComponent(searchText)}`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error('Unable to search location.');
  }

  const data = await response.json();

  if (!data.length) {
    return null;
  }

  return {
    lat: Number(data[0].lat),
    lng: Number(data[0].lon),
  };
}