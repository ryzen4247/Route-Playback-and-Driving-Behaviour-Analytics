import { TelematicsData, DetectedEvent, EventThresholds } from '@/types/fleet';

export const defaultThresholds: EventThresholds = {
  speedLimits: {
    urban: 50,
    highway: 120,
    school: 30,
  },
  harshBraking: {
    decelerationThreshold: -3.5, // m/s²
    timeWindow: 3000, // ms
  },
  suddenAcceleration: {
    accelerationThreshold: 3.0, // m/s²
    timeWindow: 3000, // ms
  },
  cableRemoval: {
    debounceTime: 2000, // ms
    stabilityTime: 5000, // ms
  },
};

export function detectEvents(
  telematicsData: TelematicsData[],
  thresholds: EventThresholds = defaultThresholds
): DetectedEvent[] {
  const events: DetectedEvent[] = [];
  
  // Sort data by timestamp
  const sortedData = [...telematicsData].sort((a, b) => a.timestamp_ms - b.timestamp_ms);
  
  // Group by vehicle
  const vehicleData = sortedData.reduce((acc, point) => {
    if (!acc[point.vehicle_id]) {
      acc[point.vehicle_id] = [];
    }
    acc[point.vehicle_id].push(point);
    return acc;
  }, {} as Record<string, TelematicsData[]>);

  // Process each vehicle's data
  Object.entries(vehicleData).forEach(([vehicleId, data]) => {
    // Detect overspeeding events
    events.push(...detectOverspeeding(data, thresholds));
    
    // Detect harsh braking and sudden acceleration
    events.push(...detectHarshDriving(data, thresholds));
    
    // Detect cable removal/connection events
    events.push(...detectCableEvents(data, thresholds));
  });

  return events;
}

function detectOverspeeding(
  data: TelematicsData[],
  thresholds: EventThresholds
): DetectedEvent[] {
  const events: DetectedEvent[] = [];
  let currentEvent: Partial<DetectedEvent> | null = null;
  
  data.forEach((point, index) => {
    const speedLimit = thresholds.speedLimits.urban; // Simplified - could use road type
    const isOverspeeding = point.speed_kmph > speedLimit;
    
    if (isOverspeeding && !currentEvent) {
      // Start new overspeeding event
      currentEvent = {
        id: `overspeeding_${point.vehicle_id}_${point.timestamp_ms}`,
        vehicle_id: point.vehicle_id,
        event_type: 'overspeeding',
        timestamp_ms: point.timestamp_ms,
        location: [point.lon, point.lat],
        details: {
          speed: point.speed_kmph,
          speedLimit,
          excess: point.speed_kmph - speedLimit,
        },
      };
    } else if (!isOverspeeding && currentEvent) {
      // End current overspeeding event
      const duration = point.timestamp_ms - currentEvent.timestamp_ms!;
      const severity = getSeverity('overspeeding', currentEvent.details!.excess);
      
      events.push({
        ...currentEvent,
        duration_ms: duration,
        severity,
      } as DetectedEvent);
      
      currentEvent = null;
    } else if (isOverspeeding && currentEvent) {
      // Update current event with max speed
      const excess = point.speed_kmph - speedLimit;
      if (excess > currentEvent.details!.excess) {
        currentEvent.details!.speed = point.speed_kmph;
        currentEvent.details!.excess = excess;
        currentEvent.location = [point.lon, point.lat];
      }
    }
  });
  
  // Close any open event
  if (currentEvent) {
    const lastPoint = data[data.length - 1];
    const duration = lastPoint.timestamp_ms - currentEvent.timestamp_ms!;
    const severity = getSeverity('overspeeding', currentEvent.details!.excess);
    
    events.push({
      ...currentEvent,
      duration_ms: duration,
      severity,
    } as DetectedEvent);
  }
  
  return events;
}

function detectHarshDriving(
  data: TelematicsData[],
  thresholds: EventThresholds
): DetectedEvent[] {
  const events: DetectedEvent[] = [];
  
  for (let i = 1; i < data.length; i++) {
    const current = data[i];
    const previous = data[i - 1];
    
    // Calculate acceleration if not provided
    let acceleration = current.accel_mps2;
    if (acceleration === undefined || acceleration === null) {
      const timeDiff = (current.timestamp_ms - previous.timestamp_ms) / 1000; // seconds
      const speedDiff = (current.speed_kmph - previous.speed_kmph) / 3.6; // m/s
      acceleration = timeDiff > 0 ? speedDiff / timeDiff : 0;
    }
    
    // Detect harsh braking
    if (acceleration <= thresholds.harshBraking.decelerationThreshold) {
      const severity = getSeverity('harsh_braking', Math.abs(acceleration));
      
      events.push({
        id: `harsh_braking_${current.vehicle_id}_${current.timestamp_ms}`,
        vehicle_id: current.vehicle_id,
        event_type: 'harsh_braking',
        timestamp_ms: current.timestamp_ms,
        location: [current.lon, current.lat],
        severity,
        details: {
          acceleration,
          speed: current.speed_kmph,
          deceleration: Math.abs(acceleration),
        },
      });
    }
    
    // Detect sudden acceleration
    if (acceleration >= thresholds.suddenAcceleration.accelerationThreshold) {
      const severity = getSeverity('sudden_acceleration', acceleration);
      
      events.push({
        id: `sudden_acceleration_${current.vehicle_id}_${current.timestamp_ms}`,
        vehicle_id: current.vehicle_id,
        event_type: 'sudden_acceleration',
        timestamp_ms: current.timestamp_ms,
        location: [current.lon, current.lat],
        severity,
        details: {
          acceleration,
          speed: current.speed_kmph,
        },
      });
    }
  }
  
  return events;
}

function detectCableEvents(
  data: TelematicsData[],
  thresholds: EventThresholds
): DetectedEvent[] {
  const events: DetectedEvent[] = [];
  let lastStableState: { ignition: number; dashcam: number; timestamp: number } | null = null;
  
  data.forEach((point, index) => {
    const currentState = {
      ignition: point.ignition_on,
      dashcam: point.dashcam_5v,
      timestamp: point.timestamp_ms,
    };
    
    if (!lastStableState) {
      lastStableState = currentState;
      return;
    }
    
    // Check for state changes
    const ignitionChanged = currentState.ignition !== lastStableState.ignition;
    const dashcamChanged = currentState.dashcam !== lastStableState.dashcam;
    const timeSinceLastChange = currentState.timestamp - lastStableState.timestamp;
    
    // Only consider changes after stability period
    if (timeSinceLastChange >= thresholds.cableRemoval.stabilityTime) {
      if (ignitionChanged || dashcamChanged) {
        // Detect cable removal (ignition on but dashcam off)
        if (currentState.ignition === 1 && currentState.dashcam === 0) {
          events.push({
            id: `cable_removal_${point.vehicle_id}_${point.timestamp_ms}`,
            vehicle_id: point.vehicle_id,
            event_type: 'cable_removal',
            timestamp_ms: point.timestamp_ms,
            location: [point.lon, point.lat],
            severity: 'high',
            details: {
              ignition_state: currentState.ignition,
              dashcam_state: currentState.dashcam,
              previous_ignition: lastStableState.ignition,
              previous_dashcam: lastStableState.dashcam,
            },
          });
        }
        
        // Detect cable disconnect/connect transitions
        if (dashcamChanged) {
          const eventType = currentState.dashcam === 1 ? 'cable_connect' : 'cable_disconnect';
          events.push({
            id: `${eventType}_${point.vehicle_id}_${point.timestamp_ms}`,
            vehicle_id: point.vehicle_id,
            event_type: 'cable_disconnect',
            timestamp_ms: point.timestamp_ms,
            location: [point.lon, point.lat],
            severity: currentState.dashcam === 0 ? 'medium' : 'low',
            details: {
              transition: `${lastStableState.dashcam} -> ${currentState.dashcam}`,
              ignition_state: currentState.ignition,
            },
          });
        }
        
        lastStableState = currentState;
      }
    }
  });
  
  return events;
}

function getSeverity(
  eventType: string,
  value: number
): 'low' | 'medium' | 'high' {
  switch (eventType) {
    case 'overspeeding':
      if (value > 30) return 'high';
      if (value > 15) return 'medium';
      return 'low';
    
    case 'harsh_braking':
      if (value > 5) return 'high';
      if (value > 4) return 'medium';
      return 'low';
    
    case 'sudden_acceleration':
      if (value > 5) return 'high';
      if (value > 4) return 'medium';
      return 'low';
    
    default:
      return 'medium';
  }
}

export function calculateTripMetrics(
  data: TelematicsData[],
  events: DetectedEvent[]
): {
  avg_speed_kmph: number;
  distance_km: number;
  duration_ms: number;
  event_counts: Record<string, number>;
} {
  if (data.length === 0) {
    return {
      avg_speed_kmph: 0,
      distance_km: 0,
      duration_ms: 0,
      event_counts: {},
    };
  }
  
  // Calculate average speed (excluding stops)
  const movingData = data.filter(point => point.speed_kmph > 1);
  const avg_speed_kmph = movingData.length > 0
    ? movingData.reduce((sum, point) => sum + point.speed_kmph, 0) / movingData.length
    : 0;
  
  // Calculate distance using Haversine formula
  let distance_km = 0;
  for (let i = 1; i < data.length; i++) {
    distance_km += calculateDistance(
      data[i - 1].lat, data[i - 1].lon,
      data[i].lat, data[i].lon
    );
  }
  
  // Calculate duration
  const duration_ms = data[data.length - 1].timestamp_ms - data[0].timestamp_ms;
  
  // Count events by type
  const event_counts = events.reduce((acc, event) => {
    acc[event.event_type] = (acc[event.event_type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  return {
    avg_speed_kmph: Math.round(avg_speed_kmph * 10) / 10,
    distance_km: Math.round(distance_km * 100) / 100,
    duration_ms,
    event_counts,
  };
}

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}