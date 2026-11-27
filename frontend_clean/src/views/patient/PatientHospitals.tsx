import React, { useState } from 'react';

import { useApp } from '../../context/AppContext';
import LiveHospitalMap from './LiveHospitalMap';

import { Hospital } from '../../types';

import {
  calculateHaversineDistance,
  calculateETA,
} from '../../utils/engine';

import {
  Activity,
  Calendar,
  Search,
} from 'lucide-react';

export const PatientHospitals: React.FC = () => {
  const {
    hospitals,
    hospitalLoadError,
    activeEvent,
    navigate,
    setSelectedHospitalId,
  } = useApp();

  // Existing AegisHealth hospital search
  const [searchTerm, setSearchTerm] = useState('');

  const [
    selectedHospitalForModal,
    setSelectedHospitalForModal,
  ] = useState<Hospital | null>(null);

  // Preserve the existing modal state.
  void selectedHospitalForModal;
  void setSelectedHospitalForModal;

  const approvedHospitals = hospitals.filter(
    (hospital) => hospital.status === 'APPROVED'
  );

  const filteredHospitals = approvedHospitals.filter(
    (hospital) =>
      hospital.name
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      hospital.specialties.some((specialty) =>
        specialty
          .toLowerCase()
          .includes(searchTerm.toLowerCase())
      )
  );

  return (
    <div className="space-y-6 font-sans">

      {/* PAGE HEADER */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">

          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-teal-200 bg-teal-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-teal-700">
                Hospital Network
              </span>

              <span className="text-xs font-medium text-emerald-600">
                Real-world hospital discovery
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Hospital Network &amp; Real-Time Capacity
            </h1>

            <p className="mt-1 max-w-2xl text-sm text-slate-500">
              Find real hospitals near your current location or search
              for hospitals around any city, area, address, or landmark.
            </p>
          </div>

          {/* Existing AegisHealth hospital search */}
          <div className="relative w-full lg:w-80">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

            <input
              type="text"
              placeholder="Search AegisHealth hospitals..."
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(event.target.value)
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-100"
            />
          </div>

        </div>
      </div>

      {/* REAL-WORLD HOSPITAL FINDER - UNCHANGED */}
      <section>
        <LiveHospitalMap />
      </section>

      {/* AEGISHEALTH HOSPITAL NETWORK - UPDATED HEADING ONLY */}
      <div className="flex flex-col gap-2 border-b border-slate-200 pb-4">
        <div className="flex items-start gap-3">

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 ring-1 ring-teal-100">
            <Activity className="h-5 w-5 text-teal-700" />
          </div>

          <div className="min-w-0">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              AegisHealth Hospital Network
            </h2>

            <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
              Explore registered hospitals, medical specialties,
              available beds, ICU capacity, and predicted patient demand.
            </p>
          </div>

        </div>
      </div>

      {/* EXISTING AEGISHEALTH HOSPITAL CARDS */}
      {hospitalLoadError && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
          Hospital data could not be loaded: {hospitalLoadError}
        </p>
      )}

      {filteredHospitals.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">

          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
            <Search className="h-5 w-5 text-slate-400" />
          </div>

          <h3 className="mt-4 font-semibold text-slate-800">
            {hospitalLoadError ? 'Hospital network unavailable' : 'No AegisHealth hospitals found'}
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            {hospitalLoadError
              ? 'Please retry after the hospital service is available.'
              : 'Try searching for a different hospital or specialty.'}
          </p>

        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

          {filteredHospitals.map((hospital) => {
            // Existing internal hospital-card distance calculation.
            // The real-world GPS map remains separate.
            const distance = calculateHaversineDistance(
              hospitalCoordinates(hospital),
              hospital.coordinates
            );

            const eta = calculateETA(
              distance,
              activeEvent !== null
            );

            return (
              <div
                key={hospital.id}
                className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
              >

                {/* HOSPITAL HEADER */}
                <div className="flex items-start justify-between gap-3">

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">

                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-teal-700">
                        {hospital.hospitalCode}
                      </span>

                      <span className="rounded-md border border-indigo-100 bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-600">
                        {hospital.tier}
                      </span>
                      <span className="rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                        {hospital.status}
                      </span>

                    </div>

                    <h3 className="mt-2 text-base font-bold text-slate-900">
                      {hospital.name}
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      {hospital.address}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <div className="text-sm font-bold text-teal-700">
                      {distance} km
                    </div>

                    <div className="text-[11px] text-slate-400">
                      ETA ~{eta} min
                    </div>
                  </div>

                </div>

                {/* MEDICAL SPECIALTIES */}
                <div className="flex flex-wrap gap-1.5">
                  {hospital.specialties.map(
                    (specialty, index) => (
                      <span
                        key={`${hospital.id}-specialty-${index}`}
                        className="rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-medium text-slate-600"
                      >
                        {specialty}
                      </span>
                    )
                  )}
                </div>

                {/* Capacity is not currently supplied by the backend API. */}
                <div className="border-t border-slate-100 pt-3 text-xs text-slate-500">
                  Hospital status: {hospital.status.toLowerCase()}. Capacity data unavailable.
                </div>

                {/* ACTION BUTTONS */}
                <div className="flex items-center gap-2 border-t border-slate-100 pt-3">

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedHospitalId(hospital.id);
                      navigate('patient/appointments');
                    }}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-teal-700 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-teal-800"
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    Book Consultation
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedHospitalId(hospital.id);
                      navigate('hospital/analysis');
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <Activity className="h-3.5 w-3.5 text-teal-600" />
                    Deep Analysis
                  </button>

                </div>

              </div>
            );
          })}

        </div>
      )}

    </div>
  );
};

/*
 * Internal helper for the existing AegisHealth hospital cards.
 * This remains separate from the real-world GPS hospital finder.
 */
function hospitalCoordinates(hospital: Hospital) {
  return hospital.coordinates;
}

export default PatientHospitals;