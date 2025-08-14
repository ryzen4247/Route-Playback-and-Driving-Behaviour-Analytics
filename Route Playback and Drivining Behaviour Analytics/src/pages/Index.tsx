import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { MapboxToken } from '@/components/MapboxToken';
import { DataUpload } from '@/components/DataUpload';
import { MapView } from '@/components/MapView';
import { VehicleSelector } from '@/components/VehicleSelector';
import { PlaybackControls } from '@/components/PlaybackControls';
import { AnalyticsDashboard } from '@/components/AnalyticsDashboard';
import { EventsList } from '@/components/EventsList';
import { TelematicsData, GroundTruthEvent, DetectedEvent, Vehicle } from '@/types/fleet';
import { detectEvents } from '@/utils/eventDetection';
import { Car, Activity, Map, BarChart3, List, Settings } from 'lucide-react';
import { toast } from 'sonner';

const Index = () => {
  // State management
  const [mapboxToken, setMapboxToken] = useState<string>('');
  const [telematicsData, setTelematicsData] = useState<TelematicsData[]>([]);
  const [groundTruthEvents, setGroundTruthEvents] = useState<GroundTruthEvent[]>([]);
  const [detectedEvents, setDetectedEvents] = useState<DetectedEvent[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<string>();
  const [currentTime, setCurrentTime] = useState<number>();
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');

  // Initialize mapbox token from localStorage
  useEffect(() => {
    const savedToken = localStorage.getItem('mapbox_token');
    if (savedToken) {
      setMapboxToken(savedToken);
    }
  }, []);

  // Process telematics data when it changes
  useEffect(() => {
    if (telematicsData.length > 0) {
      const events = detectEvents(telematicsData);
      setDetectedEvents(events);
      
      // Extract unique vehicles
      const uniqueVehicleIds = Array.from(new Set(telematicsData.map(d => d.vehicle_id)));
      const vehicleList = uniqueVehicleIds.map(id => ({
        id,
        name: `Vehicle ${id}`,
        status: 'active' as const,
      }));
      setVehicles(vehicleList);
      
      toast.success(`Detected ${events.length} events from ${telematicsData.length} data points`);
    }
  }, [telematicsData]);

  const handleTelematicsData = (data: TelematicsData[]) => {
    setTelematicsData(data);
    setCurrentTime(undefined);
    setIsPlaying(false);
  };

  const handleEventClick = (event: DetectedEvent) => {
    setCurrentTime(event.timestamp_ms);
    setSelectedVehicle(event.vehicle_id);
    setActiveTab('map');
    toast.info(`Jumped to ${event.event_type} event at ${new Date(event.timestamp_ms).toLocaleTimeString()}`);
  };

  // Show mapbox token setup if not configured
  if (!mapboxToken) {
    return (
      <div className="min-h-screen bg-gradient-dashboard p-4 flex items-center justify-center">
        <div className="w-full max-w-md">
          <MapboxToken onTokenSet={setMapboxToken} />
        </div>
      </div>
    );
  }

  // Show data upload if no data
  if (telematicsData.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-dashboard p-4">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Header */}
          <Card className="bg-gradient-card shadow-card border-border">
            <CardHeader className="text-center">
              <div className="mx-auto w-16 h-16 bg-gradient-primary rounded-2xl flex items-center justify-center mb-4">
                <Car className="h-8 w-8 text-primary-foreground" />
              </div>
              <CardTitle className="text-3xl font-bold text-foreground">
                Route Playback and Driving Behaviour Analytics
              </CardTitle>
              <p className="text-lg text-muted-foreground">
                Advanced route playback and driving behavior analysis
              </p>
            </CardHeader>
          </Card>

          {/* Data Upload */}
          <DataUpload 
            onTelematicsData={handleTelematicsData}
            onGroundTruthEvents={setGroundTruthEvents}
          />

          {/* Features Preview */}
          <Card className="bg-gradient-card shadow-card border-border">
            <CardHeader>
              <CardTitle className="text-xl text-foreground">Features</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div className="text-center p-4">
                  <Map className="h-8 w-8 mx-auto mb-2 text-primary" />
                  <h3 className="font-medium text-foreground">Interactive Maps</h3>
                  <p className="text-sm text-muted-foreground">Route visualization with event markers</p>
                </div>
                <div className="text-center p-4">
                  <Activity className="h-8 w-8 mx-auto mb-2 text-primary" />
                  <h3 className="font-medium text-foreground">Route Playback</h3>
                  <p className="text-sm text-muted-foreground">Time-based route replay with controls</p>
                </div>
                <div className="text-center p-4">
                  <BarChart3 className="h-8 w-8 mx-auto mb-2 text-primary" />
                  <h3 className="font-medium text-foreground">Analytics</h3>
                  <p className="text-sm text-muted-foreground">Comprehensive driving behavior metrics</p>
                </div>
                <div className="text-center p-4">
                  <List className="h-8 w-8 mx-auto mb-2 text-primary" />
                  <h3 className="font-medium text-foreground">Event Detection</h3>
                  <p className="text-sm text-muted-foreground">Automated analysis of driving events</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Main dashboard
  return (
    <div className="min-h-screen bg-gradient-dashboard">
      <div className="container mx-auto p-4 space-y-6">
        {/* Header */}
        <Card className="bg-gradient-card shadow-card border-border">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-primary rounded-lg flex items-center justify-center">
                  <Car className="h-5 w-5 text-primary-foreground" />
                </div>
                <div>
                  <CardTitle className="text-xl text-foreground">Route Playback and Driving Behaviour Analytics</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    {telematicsData.length} data points • {detectedEvents.length} events detected
                  </p>
                </div>
              </div>
              <Button
                onClick={() => {
                  setTelematicsData([]);
                  setDetectedEvents([]);
                  setGroundTruthEvents([]);
                  setVehicles([]);
                  setSelectedVehicle(undefined);
                  setCurrentTime(undefined);
                  setIsPlaying(false);
                }}
                variant="outline"
              >
                Load New Data
              </Button>
            </div>
          </CardHeader>
        </Card>

        <div className="grid gap-6 lg:grid-cols-4">
          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-4">
            <VehicleSelector
              vehicles={vehicles}
              telematicsData={telematicsData}
              selectedVehicle={selectedVehicle}
              onVehicleSelect={setSelectedVehicle}
            />
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="dashboard" className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4" />
                  Analytics
                </TabsTrigger>
                <TabsTrigger value="map" className="flex items-center gap-2">
                  <Map className="h-4 w-4" />
                  Map
                </TabsTrigger>
                <TabsTrigger value="events" className="flex items-center gap-2">
                  <List className="h-4 w-4" />
                  Events
                </TabsTrigger>
                <TabsTrigger value="settings" className="flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  Settings
                </TabsTrigger>
              </TabsList>

              <TabsContent value="dashboard" className="space-y-6">
                <AnalyticsDashboard
                  telematicsData={telematicsData}
                  events={detectedEvents}
                  selectedVehicle={selectedVehicle}
                />
              </TabsContent>

              <TabsContent value="map" className="space-y-4">
                <div className="h-96">
                  <MapView
                    telematicsData={telematicsData}
                    events={detectedEvents}
                    vehicles={vehicles}
                    selectedVehicle={selectedVehicle}
                    currentTime={currentTime}
                    mapboxToken={mapboxToken}
                  />
                </div>
                <PlaybackControls
                  telematicsData={telematicsData}
                  selectedVehicle={selectedVehicle}
                  onTimeChange={setCurrentTime}
                  onPlayStateChange={setIsPlaying}
                />
              </TabsContent>

              <TabsContent value="events">
                <EventsList
                  events={detectedEvents}
                  selectedVehicle={selectedVehicle}
                  onEventClick={handleEventClick}
                />
              </TabsContent>

              <TabsContent value="settings">
                <Card className="bg-gradient-card shadow-card border-border">
                  <CardHeader>
                    <CardTitle className="text-foreground">Configuration</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h3 className="text-sm font-medium text-foreground mb-2">Mapbox Token</h3>
                      <div className="flex gap-2">
                        <Button
                          onClick={() => {
                            localStorage.removeItem('mapbox_token');
                            setMapboxToken('');
                          }}
                          variant="outline"
                        >
                          Reset Token
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
