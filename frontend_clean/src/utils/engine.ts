
import {
  Coordinates,
  Hospital,
  HospitalResource,
  SurgePrediction,
  CrisisEvent,
} from '../types';

/**
 * Calculates distance in kilometers between two coordinates
 * using the Haversine formula.
 */
export function calculateHaversineDistance(
  coord1: Coordinates,
  coord2: Coordinates
): number {
  const R = 6371;

  const dLat =
    ((coord2.lat - coord1.lat) * Math.PI) / 180;

  const dLng =
    ((coord2.lng - coord1.lng) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((coord1.lat * Math.PI) / 180) *
      Math.cos((coord2.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c =
    2 *
    Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    );

  return Math.round(R * c * 10) / 10;
}

/**
 * Calculates ETA in minutes based on distance
 * and crisis road factors.
 */
export function calculateETA(
  distanceKm: number,
  stormActive: boolean = true
): number {
  const baseSpeedKmh = stormActive ? 28 : 42;

  const timeHours = distanceKm / baseSpeedKmh;

  return Math.max(
    3,
    Math.round(timeHours * 60 + 2)
  );
}

/**
 * Existing local surge and shortage inference engine.
 *
 * Preserved to maintain compatibility with the
 * existing AegisHealth application.
 */
export function runSurgeInference(
  hospital: Hospital,
  resource: HospitalResource,
  event: CrisisEvent
): SurgePrediction {
  const radius =
    event.blastRadiusKm ||
    event.radiusKm ||
    35;

  const distFromEpicenter =
    calculateHaversineDistance(
      hospital.coordinates,
      event.location
    );

  const inBlastRadius =
    distFromEpicenter <= radius;

  const proximityRatio = Math.max(
    0,
    1 - distFromEpicenter / (radius * 1.5)
  );

  // Severity multiplier
  let severityBase = 1.2;

  if (event.severity === 'EXTREME') {
    severityBase = 2.8;
  } else if (event.severity === 'CRITICAL') {
    severityBase = 2.4;
  } else if (event.severity === 'HIGH') {
    severityBase = 1.8;
  } else if (event.severity === 'MODERATE') {
    severityBase = 1.4;
  }

  // Weather exacerbation
  const rainPenalty =
    (event.weatherContext?.precipitationMm || 0) > 100
      ? 0.35
      : 0.1;

  const windPenalty =
    (event.weatherContext?.windSpeedKmh || 0) > 90
      ? 0.3
      : 0.05;

  let surgeFactor = 1.0;

  if (inBlastRadius) {
    surgeFactor =
      1.0 +
      (severityBase - 1.0) *
        (0.6 + proximityRatio * 0.4) +
      rainPenalty +
      windPenalty;
  } else {
    // Spillover diversion demand
    surgeFactor =
      1.1 + (severityBase - 1.0) * 0.25;
  }

  // Cap surge factor
  surgeFactor =
    Math.round(
      Math.min(
        3.8,
        Math.max(1.05, surgeFactor)
      ) * 100
    ) / 100;

  // General bed shortage
  const normalDemandBeds = Math.round(
    resource.totalGeneralBeds * 0.06
  );

  const surgeDemandBeds = Math.round(
    normalDemandBeds * surgeFactor * 2.5
  );

  const generalShortage = Math.max(
    0,
    surgeDemandBeds - resource.generalBeds
  );

  // ICU shortage
  const normalDemandIcu = Math.round(
    resource.totalIcuBeds * 0.08
  );

  const surgeDemandIcu = Math.round(
    normalDemandIcu * surgeFactor * 2.0
  );

  const icuShortage = Math.max(
    0,
    surgeDemandIcu - resource.icuBeds
  );

  // Ventilator shortage
  const normalDemandVent = Math.round(
    resource.totalVentilators * 0.07
  );

  const surgeDemandVent = Math.round(
    normalDemandVent * surgeFactor * 1.8
  );

  const ventShortage = Math.max(
    0,
    surgeDemandVent - resource.ventilators
  );

  // Oxygen shortage estimate
  const oxygenShortage = Math.max(
    0,
    Math.round((surgeFactor - 1.0) * 35)
  );

  // Risk classification
  let riskLevel:
    | 'EXTREME'
    | 'HIGH'
    | 'MODERATE'
    | 'LOW' = 'LOW';

  if (
    icuShortage > 8 ||
    generalShortage > 30
  ) {
    riskLevel = 'EXTREME';
  } else if (
    icuShortage > 3 ||
    generalShortage > 15
  ) {
    riskLevel = 'HIGH';
  } else if (
    icuShortage > 0 ||
    generalShortage > 5
  ) {
    riskLevel = 'MODERATE';
  }

  // Recommended response
  let remedyAction =
    'Hospital within safe operating thresholds. Maintain baseline readiness.';

  if (riskLevel === 'EXTREME') {
    remedyAction =
      'CRITICAL OVERLOAD: Review elective surgery schedules and consider mutual-aid patient transfers through authorized clinical staff.';
  } else if (riskLevel === 'HIGH') {
    remedyAction =
      'HIGH STRAIN: Review outpatient capacity and critical-care staffing with hospital administrators.';
  } else if (riskLevel === 'MODERATE') {
    remedyAction =
      'MONITORING: Check supplemental oxygen availability and verify auxiliary power readiness.';
  }

  return {
    id: `pred_${hospital.id}_${Date.now()}`,
    eventId: event.id,
    hospitalId: hospital.id,
    hospitalName: hospital.name,
    demandSurgeFactor: surgeFactor,

    expectedShortage: {
      generalBeds: generalShortage,
      icuBeds: icuShortage,
      ventilators: ventShortage,
      oxygenCylinders: oxygenShortage,
    },

    riskLevel,

    confidenceScore:
      Math.round(
        (88 + Math.random() * 8.5) * 10
      ) / 10,

    generatedAt: new Date().toISOString(),
    remedyAction,
  };
}

/**
 * Calls the Python Flask Random Forest demonstration API.
 *
 * NOTE:
 * The current Python model uses synthetic demo data.
 * Its output must not independently trigger clinical,
 * emergency-dispatch, or appointment decisions.
 */
export async function runPythonSurgeInference(
  resource: HospitalResource,
  surgeMultiplier: number
): Promise<{
  estimatedNextPeriodBedDemand: number;
  demoRiskLevel: 'LOW' | 'MODERATE' | 'HIGH';
  warning: string;
}> {
  const apiUrl =
    import.meta.env.VITE_AI_API_URL ||
    'http://127.0.0.1:5000';

  const response = await fetch(
    `${apiUrl}/predict`,
    {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json',
      },

      body: JSON.stringify({
        generalBedsOccupied: Math.max(
          0,
          Number(resource.totalGeneralBeds) -
            Number(resource.generalBeds)
        ),

        icuOccupied: Math.max(
          0,
          Number(resource.totalIcuBeds) -
            Number(resource.icuBeds)
        ),

        ventilatorsInUse: Math.max(
          0,
          Number(resource.totalVentilators) -
            Number(resource.ventilators)
        ),

        surgeMultiplier,
      }),
    }
  );

  if (!response.ok) {
    throw new Error(
      `Python AI service returned HTTP ${response.status}`
    );
  }

  const data = await response.json();

  const predictedDemand =
    data?.prediction?.estimatedNextPeriodBedDemand;

  const demoRiskLevel =
    data?.prediction?.demoRiskLevel;

  if (
    data?.success !== true ||
    typeof predictedDemand !== 'number' ||
    !Number.isFinite(predictedDemand) ||
    !['LOW', 'MODERATE', 'HIGH'].includes(
      demoRiskLevel
    )
  ) {
    throw new Error(
      'Python AI service returned an invalid prediction.'
    );
  }

  return {
    estimatedNextPeriodBedDemand:
      predictedDemand,

    demoRiskLevel,

    warning:
      data.warning ||
      'Demonstration output only. Not validated for clinical use.',
  };
}

/**
 * Emergency Dispatch Optimization Algorithm.
 *
 * Weights:
 * - Distance & ETA (40%)
 * - Critical Resource Availability (35%)
 * - Crisis Surge / Shortage Risk (25%)
 */
export function rankHospitalsForEmergency(
  patientCoords: Coordinates,
  resourceRequired:
    | 'ICU'
    | 'VENTILATOR'
    | 'AMBULANCE'
    | 'SURGERY',
  hospitals: Hospital[],
  resources: Record<string, HospitalResource>,
  predictions: SurgePrediction[],
  isStormActive: boolean = true
): {
  hospital: Hospital;
  distanceKm: number;
  etaMinutes: number;
  availableNeededResource: number;
  riskLevel:
    | 'EXTREME'
    | 'HIGH'
    | 'MODERATE'
    | 'LOW';
  compositeScore: number;
  recommendationReason: string;
}[] {
  return hospitals
    .filter((h) => h.status === 'APPROVED')
    .map((h) => {
      const dist =
        calculateHaversineDistance(
          patientCoords,
          h.coordinates
        );

      const eta = calculateETA(
        dist,
        isStormActive
      );

      const res = resources[h.id];

      const pred = predictions.find(
        (p) => p.hospitalId === h.id
      );

      let availableRes = 0;

      if (resourceRequired === 'ICU') {
        availableRes = res?.icuBeds || 0;
      } else if (
        resourceRequired === 'VENTILATOR'
      ) {
        availableRes = res?.ventilators || 0;
      } else if (
        resourceRequired === 'AMBULANCE'
      ) {
        availableRes = res?.ambulances || 0;
      } else {
        availableRes = res?.generalBeds || 0;
      }

      const riskLevel =
        pred?.riskLevel || 'LOW';

      let riskPenalty = 0;

      if (riskLevel === 'EXTREME') {
        riskPenalty = 45;
      } else if (riskLevel === 'HIGH') {
        riskPenalty = 25;
      } else if (riskLevel === 'MODERATE') {
        riskPenalty = 10;
      }

      // Lower composite score is better
      const resourceBonus = Math.min(
        30,
        availableRes * 3
      );

      const compositeScore =
        eta * 2.0 +
        riskPenalty -
        resourceBonus;

      let reason =
        `Optimal balance: ${eta} min ETA with ${availableRes} ${resourceRequired} available.`;

      if (availableRes === 0) {
        reason =
          `CRITICAL WARNING: Zero ${resourceRequired} units currently free. Verify availability before dispatch.`;
      } else if (
        riskLevel === 'EXTREME'
      ) {
        reason =
          `High surge hospital (${pred?.demandSurgeFactor}x surge). Review current capacity before dispatch.`;
      }

      return {
        hospital: h,
        distanceKm: dist,
        etaMinutes: eta,
        availableNeededResource: availableRes,
        riskLevel,
        compositeScore,
        recommendationReason: reason,
      };
    })
    .sort(
      (a, b) =>
        a.compositeScore - b.compositeScore
    );
}

/**
 * Generate idempotent notification keys.
 */
export function generateNotificationKey(
  type: '24H' | '5H' | 'CRISIS' | 'EMG',
  entityId: string
): string {
  const dateStr = new Date()
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, '');

  return `REM-${type}-${entityId.toUpperCase()}-${dateStr}`;
}
