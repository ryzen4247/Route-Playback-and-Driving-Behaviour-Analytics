export interface TelematicsData {
  timestamp_ms: number;
  vehicle_id: string;
  lat: number;
  lon: number;
  speed_kmph: number;
  accel_mps2?: number;
  ignition_on: 0 | 1;
  dashcam_5v: 0 | 1;
}

export interface GroundTruthEvent {
  vehicle_id: string;
  event_type: string;
  start_ts_ms: number;
  end_ts_ms: number;
}

export interface DetectedEvent {
  id: string;
  vehicle_id: string;
  event_type: 'overspeeding' | 'harsh_braking' | 'sudden_acceleration' | 'cable_removal' | 'cable_disconnect';
  timestamp_ms: number;
  duration_ms?: number;
  severity: 'low' | 'medium' | 'high';
  location: [number, number];
  details: Record<string, any>;
}

export interface Vehicle {
  id: string;
  name: string;
  status: 'active' | 'inactive' | 'maintenance';
  currentLocation?: [number, number];
  lastUpdate?: number;
}

export interface Trip {
  vehicle_id: string;
  trip_id: string;
  start_ts: number;
  end_ts: number;
  avg_speed_kmph: number;
  distance_km: number;
  route: [number, number][];
  events: DetectedEvent[];
}

export interface EventThresholds {
  speedLimits: {
    urban: number;
    highway: number;
    school: number;
  };
  harshBraking: {
    decelerationThreshold: number;
    timeWindow: number;
  };
  suddenAcceleration: {
    accelerationThreshold: number;
    timeWindow: number;
  };
  cableRemoval: {
    debounceTime: number;
    stabilityTime: number;
  };
}