export type HeatCell = {
  lat: number;
  lng: number;
  intensity: number;
  weight: number;
  label: string;
};

export type AiInsight = {
  provider: string;
  liveDrivers: number;
  activeRides: number;
  totalRides: number;
  completedRides: number;
  demand: {
    peakHour: boolean;
    hour: number;
    busyAreas: HeatCell[];
    driverShortageRisk: boolean;
    forecast: { nextHourDemand: number; confidence: number };
  };
  surge: {
    multiplier: number;
    fareIncreasePercent: number;
    strategy: string;
    incentives: Array<{
      type: string;
      label: string;
      amountPkr?: number;
      reason?: string;
    }>;
    message: string;
    balance: Record<string, number>;
  };
  heatmap: HeatCell[];
  avgEtaSeconds: number;
  avgOccupancy: number;
  revenuePkr: number;
  routeEfficiency: number;
  driverPerformance: Array<Record<string, unknown>>;
  passengerActivity: number;
  fraudAlerts: Array<{
    type: string;
    message: string;
    severity: string;
    at: string;
  }>;
  narrative: string;
};

export type AiRecommendation = {
  id: string;
  type: string;
  title: string;
  detail: string;
  priority: number;
};

export type RideAnalysis = {
  rideId: string;
  provider: string;
  narrative: string;
  eta: {
    etaSeconds: number;
    delaySeconds: number;
    confidence: number;
    arrivalWindow: {
      earliestIso: string;
      latestIso: string;
      centerIso: string;
    };
  };
  route: {
    chosen: { id: string; label: string; reason: string; score: number };
    alternatives: Array<{ id: string; label: string; reason: string; score: number }>;
    efficiency: { efficiencyScore: number };
    smartPickup: Array<Record<string, unknown>>;
    smartDropoff: Array<Record<string, unknown>>;
  };
  multiPassenger: {
    pickupOrder: string[];
    dropoffOrder: string[];
    totalDetourMeters: number;
    estimatedFuelLiters: number;
    totalTravelTimeSeconds: number;
    score: number;
  };
  safety: { safe: boolean; alerts: Array<{ type: string; message: string; severity: string }> };
};
