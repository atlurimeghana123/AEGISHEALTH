import React, { useEffect, useState } from 'react';
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import {
  findNearbyHospitals,
  searchLocation,
  type Coordinates,
  type RealHospital,
} from '../services/hospitalSearch';

interface LiveHospitalMapProps {
  initialLocation?: Coordinates;
  radiusKm?: number;
  onHospitalSelect?: (hospital: RealHospital) => void;
}

const userIcon = L.divIcon({
  className: '',
  html: `
    <div style="
      width: 22px;
      height: 22px;
      background: #16a34a;
      border: 4px solid white;
      border-radius: 50%;
      box-shadow: 0 2px 8px rgba(0,0,0,.35);
    "></div>
  `,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

const hospitalIcon = L.divIcon({
  className: '',
  html: `
    <div style="
      width: 34px;
      height: 34px;
      background: white;
      border: 3px solid #0f766e;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 8px rgba(0,0,0,.25);
      font-size: 18px;
    ">🏥</div>
  `,
  iconSize: [34, 34],
  iconAnchor: [17, 17],
});

const formatDistance = (km: number) => {
  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }

  return `${km.toFixed(1)} km`;
};

const MapRecenter: React.FC<{ location: Coordinates }> = ({ location }) => {
  const map = useMap();

  useEffect(() => {
    map.setView([location.lat, location.lng], 13);
  }, [location, map]);

  return null;
};

export const LiveHospitalMap: React.FC<LiveHospitalMapProps> = ({
  initialLocation,
  radiusKm: initialRadius = 10,
  onHospitalSelect,
}) => {
  const [location, setLocation] = useState<Coordinates | null>(
    initialLocation ?? null
  );

  const [hospitals, setHospitals] = useState<RealHospital[]>([]);
  const [radiusKm, setRadiusKm] = useState(initialRadius);

  const [searchText, setSearchText] = useState('');

  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);

  const [error, setError] = useState('');
  const [searchMessage, setSearchMessage] = useState('');

  const loadHospitals = async (
    targetLocation: Coordinates,
    targetRadius = radiusKm
  ) => {
    setLoading(true);
    setError('');
    setSearchMessage('');

    try {
      const results = await findNearbyHospitals(
        targetLocation,
        targetRadius
      );

      setHospitals(results);
    } catch (err) {
      console.error(err);

      setError(
        'Unable to load nearby hospitals. Please try again.'
      );

      setHospitals([]);
    } finally {
      setLoading(false);
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setError(
        'Location services are not supported by this browser.'
      );
      return;
    }

    setLocationLoading(true);
    setError('');
    setSearchMessage('');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const currentLocation: Coordinates = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };

        setLocation(currentLocation);

        await loadHospitals(currentLocation);

        setLocationLoading(false);
      },
      (geoError) => {
        console.error(geoError);

        let message =
          'Unable to get your current location.';

        if (geoError.code === geoError.PERMISSION_DENIED) {
          message =
            'Location permission was denied. Please allow location access in your browser.';
        }

        if (geoError.code === geoError.POSITION_UNAVAILABLE) {
          message =
            'Your current location is unavailable.';
        }

        if (geoError.code === geoError.TIMEOUT) {
          message =
            'Getting your location took too long. Please try again.';
        }

        setError(message);
        setLocationLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  };

  const handleSearch = async (
    event: React.FormEvent
  ) => {
    event.preventDefault();

    if (!searchText.trim()) {
      setError('Enter a city, area, address, or landmark.');
      return;
    }

    setLoading(true);
    setError('');
    setSearchMessage('');

    try {
      const result = await searchLocation(
        searchText.trim()
      );

      if (!result) {
        setError(
          'Location not found. Try a different search.'
        );
        setHospitals([]);
        return;
      }

      setLocation(result);

      const results = await findNearbyHospitals(
        result,
        radiusKm
      );

      setHospitals(results);

      setSearchMessage(
        `Showing hospitals near "${searchText.trim()}"`
      );
    } catch (err) {
      console.error(err);

      setError(
        'Unable to search this location. Please try again.'
      );

      setHospitals([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRadiusChange = async (
    newRadius: number
  ) => {
    setRadiusKm(newRadius);

    if (!location) {
      return;
    }

    await loadHospitals(location, newRadius);
  };

  const openDirections = (hospital: RealHospital) => {
    const url =
      `https://www.google.com/maps/dir/?api=1` +
      `&destination=${hospital.lat},${hospital.lng}`;

    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-4">
      {/* Search + location controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row">
          <form
            onSubmit={handleSearch}
            className="flex flex-1 gap-2"
          >
            <input
              type="text"
              value={searchText}
              onChange={(event) =>
                setSearchText(event.target.value)
              }
              placeholder="Search city, area, address or landmark..."
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:bg-white"
            />

            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Search
            </button>
          </form>

          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={locationLoading}
            className="rounded-xl border border-teal-200 bg-teal-50 px-5 py-3 text-sm font-semibold text-teal-800 transition hover:bg-teal-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {locationLoading
              ? 'Locating...'
              : '📍 Use My Location'}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Search radius
          </span>

          {[5, 10, 25, 50].map((radius) => (
            <button
              key={radius}
              type="button"
              onClick={() =>
                handleRadiusChange(radius)
              }
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                radiusKm === radius
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {radius} km
            </button>
          ))}
        </div>

        {searchMessage && (
          <p className="mt-3 text-sm text-teal-700">
            {searchMessage}
          </p>
        )}

        {error && (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
      </div>

      {/* Map */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="h-[500px]">
          {location ? (
            <MapContainer
              center={[location.lat, location.lng]}
              zoom={13}
              scrollWheelZoom
              className="h-full w-full"
            >
              <MapRecenter location={location} />

              <TileLayer
                attribution='&copy; OpenStreetMap contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              <Marker
                position={[
                  location.lat,
                  location.lng,
                ]}
                icon={userIcon}
              >
                <Popup>
                  <strong>Selected Location</strong>
                  <br />
                  {location.lat.toFixed(5)},{' '}
                  {location.lng.toFixed(5)}
                </Popup>
              </Marker>

              {hospitals.map((hospital) => (
                <Marker
                  key={hospital.id}
                  position={[
                    hospital.lat,
                    hospital.lng,
                  ]}
                  icon={hospitalIcon}
                >
                  <Popup>
                    <div className="min-w-[200px]">
                      <h3 className="font-semibold text-slate-900">
                        {hospital.name}
                      </h3>

                      {hospital.address && (
                        <p className="mt-1 text-xs text-slate-500">
                          {hospital.address}
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          onHospitalSelect?.(hospital);
                          openDirections(hospital);
                        }}
                        className="mt-3 rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white"
                      >
                        Get Directions
                      </button>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          ) : (
            <div className="flex h-full items-center justify-center bg-slate-50">
              <div className="text-center">
                <div className="text-4xl">📍</div>

                <h3 className="mt-3 font-semibold text-slate-800">
                  Find hospitals near you
                </h3>

                <p className="mt-1 max-w-sm text-sm text-slate-500">
                  Use your current location or search
                  for a city, area, address, or landmark.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Hospital results */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">
              Nearby Hospitals
            </h2>

            <p className="text-sm text-slate-500">
              {location
                ? `${hospitals.length} hospitals found within ${radiusKm} km`
                : 'Select a location to search'}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Finding real hospitals nearby...
          </div>
        ) : hospitals.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            No hospitals to display yet.
          </div>
        ) : (
          <div className="mt-4 grid gap-3">
            {hospitals.map((hospital) => {
              const distance =
                location
                  ? calculateDistance(
                      location,
                      {
                        lat: hospital.lat,
                        lng: hospital.lng,
                      }
                    )
                  : 0;

              return (
                <div
                  key={hospital.id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-teal-200 hover:bg-teal-50/30 md:flex-row md:items-center md:justify-between"
                >
                  <div className="min-w-0">
                    <h3 className="font-semibold text-slate-900">
                      {hospital.name}
                    </h3>

                    {hospital.address && (
                      <p className="mt-1 text-sm text-slate-500">
                        {hospital.address}
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
                      <span>
                        📏 {formatDistance(distance)}
                      </span>

                      <span>
                        OpenStreetMap
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onHospitalSelect?.(hospital);
                      openDirections(hospital);
                    }}
                    className="shrink-0 rounded-lg border border-teal-200 bg-white px-4 py-2 text-sm font-semibold text-teal-700 hover:bg-teal-50"
                  >
                    Directions
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

function calculateDistance(
  pointA: Coordinates,
  pointB: Coordinates
): number {
  const earthRadiusKm = 6371;

  const lat1 =
    (pointA.lat * Math.PI) / 180;

  const lat2 =
    (pointB.lat * Math.PI) / 180;

  const deltaLat =
    ((pointB.lat - pointA.lat) * Math.PI) /
    180;

  const deltaLng =
    ((pointB.lng - pointA.lng) * Math.PI) /
    180;

  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) *
      Math.cos(lat2) *
      Math.sin(deltaLng / 2) ** 2;

  const c =
    2 *
    Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    );

  return earthRadiusKm * c;
}

export default LiveHospitalMap;