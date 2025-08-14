import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { TelematicsData, DetectedEvent, Vehicle } from '@/types/fleet';
import { Card } from '@/components/ui/card';

interface MapViewProps {
  telematicsData: TelematicsData[];
  events: DetectedEvent[];
  vehicles: Vehicle[];
  selectedVehicle?: string;
  currentTime?: number;
  mapboxToken: string;
}

export const MapView = ({ 
  telematicsData, 
  events, 
  vehicles, 
  selectedVehicle, 
  currentTime,
  mapboxToken 
}: MapViewProps) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  useEffect(() => {
    if (!mapContainer.current || !mapboxToken) return;

    mapboxgl.accessToken = mapboxToken;
    
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [0, 0],
      zoom: 2,
      pitch: 45,
    });

    map.current.addControl(
      new mapboxgl.NavigationControl({
        visualizePitch: true,
      }),
      'top-right'
    );

    map.current.on('load', () => {
      setMapLoaded(true);
    });

    return () => {
      map.current?.remove();
    };
  }, [mapboxToken]);

  useEffect(() => {
    if (!map.current || !mapLoaded || !telematicsData.length) return;

    // Filter data by selected vehicle
    const filteredData = selectedVehicle 
      ? telematicsData.filter(d => d.vehicle_id === selectedVehicle)
      : telematicsData;

    if (!filteredData.length) return;

    // Create route GeoJSON
    const routeGeoJSON = {
      type: 'Feature' as const,
      geometry: {
        type: 'LineString' as const,
        coordinates: filteredData.map(point => [point.lon, point.lat])
      },
      properties: {}
    };

    // Add route source and layer
    if (map.current!.getSource('route')) {
      (map.current!.getSource('route') as mapboxgl.GeoJSONSource).setData(routeGeoJSON);
    } else {
      map.current!.addSource('route', {
        type: 'geojson',
        data: routeGeoJSON
      });

      map.current!.addLayer({
        id: 'route',
        type: 'line',
        source: 'route',
        layout: {
          'line-join': 'round',
          'line-cap': 'round'
        },
        paint: {
          'line-color': '#3b82f6',
          'line-width': 4,
          'line-opacity': 0.8
        }
      });
    }

    // Add event markers
    const eventGeoJSON = {
      type: 'FeatureCollection' as const,
      features: events
        .filter(event => !selectedVehicle || event.vehicle_id === selectedVehicle)
        .map(event => ({
          type: 'Feature' as const,
          geometry: {
            type: 'Point' as const,
            coordinates: event.location
          },
          properties: {
            event_type: event.event_type,
            severity: event.severity,
            timestamp: event.timestamp_ms,
            vehicle_id: event.vehicle_id
          }
        }))
    };

    if (map.current!.getSource('events')) {
      (map.current!.getSource('events') as mapboxgl.GeoJSONSource).setData(eventGeoJSON);
    } else {
      map.current!.addSource('events', {
        type: 'geojson',
        data: eventGeoJSON
      });

      map.current!.addLayer({
        id: 'events',
        type: 'circle',
        source: 'events',
        paint: {
          'circle-radius': [
            'case',
            ['==', ['get', 'severity'], 'high'], 8,
            ['==', ['get', 'severity'], 'medium'], 6,
            4
          ],
          'circle-color': [
            'case',
            ['==', ['get', 'event_type'], 'overspeeding'], '#ef4444',
            ['==', ['get', 'event_type'], 'harsh_braking'], '#f59e0b',
            ['==', ['get', 'event_type'], 'sudden_acceleration'], '#f59e0b',
            ['==', ['get', 'event_type'], 'cable_removal'], '#8b5cf6',
            '#6b7280'
          ],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff'
        }
      });
    }

    // Fit map to route bounds
    if (filteredData.length > 0) {
      const bounds = new mapboxgl.LngLatBounds();
      filteredData.forEach(point => {
        bounds.extend([point.lon, point.lat]);
      });
      map.current!.fitBounds(bounds, { padding: 50 });
    }

  }, [telematicsData, events, selectedVehicle, mapLoaded]);

  // Handle time-based playback
  useEffect(() => {
    if (!map.current || !mapLoaded || !currentTime || !telematicsData.length) return;

    const currentData = telematicsData.filter(d => 
      d.timestamp_ms <= currentTime && 
      (!selectedVehicle || d.vehicle_id === selectedVehicle)
    );

    if (currentData.length === 0) return;

    // Update route to show only up to current time
    const routeGeoJSON = {
      type: 'Feature' as const,
      geometry: {
        type: 'LineString' as const,
        coordinates: currentData.map(point => [point.lon, point.lat])
      },
      properties: {}
    };

    if (map.current!.getSource('route')) {
      (map.current!.getSource('route') as mapboxgl.GeoJSONSource).setData(routeGeoJSON);
    }

    // Show current vehicle position
    const currentPosition = currentData[currentData.length - 1];
    if (currentPosition) {
      const vehicleGeoJSON = {
        type: 'Feature' as const,
        geometry: {
          type: 'Point' as const,
          coordinates: [currentPosition.lon, currentPosition.lat]
        },
        properties: {
          vehicle_id: currentPosition.vehicle_id,
          speed: currentPosition.speed_kmph
        }
      };

      if (map.current!.getSource('vehicle-position')) {
        (map.current!.getSource('vehicle-position') as mapboxgl.GeoJSONSource).setData(vehicleGeoJSON);
      } else {
        map.current!.addSource('vehicle-position', {
          type: 'geojson',
          data: vehicleGeoJSON
        });

        map.current!.addLayer({
          id: 'vehicle-position',
          type: 'circle',
          source: 'vehicle-position',
          paint: {
            'circle-radius': 8,
            'circle-color': '#10b981',
            'circle-stroke-width': 3,
            'circle-stroke-color': '#ffffff'
          }
        });
      }
    }

  }, [currentTime, telematicsData, selectedVehicle, mapLoaded]);

  return (
    <Card className="h-full bg-gradient-card shadow-card border-border overflow-hidden">
      <div ref={mapContainer} className="w-full h-full" />
    </Card>
  );
};