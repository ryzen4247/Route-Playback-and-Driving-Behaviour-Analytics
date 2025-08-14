import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Car, MapPin, Clock } from "lucide-react";
import { Vehicle, TelematicsData } from "@/types/fleet";

interface VehicleSelectorProps {
  vehicles: Vehicle[];
  telematicsData: TelematicsData[];
  selectedVehicle?: string;
  onVehicleSelect: (vehicleId: string | undefined) => void;
}

export const VehicleSelector = ({ 
  vehicles, 
  telematicsData, 
  selectedVehicle, 
  onVehicleSelect 
}: VehicleSelectorProps) => {
  
  // Calculate vehicle stats from telematics data
  const getVehicleStats = (vehicleId: string) => {
    const vehicleData = telematicsData.filter(d => d.vehicle_id === vehicleId);
    if (vehicleData.length === 0) return null;
    
    const latestData = vehicleData[vehicleData.length - 1];
    const dataPoints = vehicleData.length;
    const avgSpeed = vehicleData.reduce((sum, d) => sum + d.speed_kmph, 0) / vehicleData.length;
    
    return {
      lastUpdate: latestData.timestamp_ms,
      dataPoints,
      avgSpeed: Math.round(avgSpeed * 10) / 10,
      currentSpeed: latestData.speed_kmph,
      location: [latestData.lat, latestData.lon] as [number, number],
    };
  };

  // Get unique vehicles from telematics data
  const uniqueVehicles = Array.from(new Set(telematicsData.map(d => d.vehicle_id)))
    .map(id => {
      const existing = vehicles.find(v => v.id === id);
      const stats = getVehicleStats(id);
      
      return existing || {
        id,
        name: `Vehicle ${id}`,
        status: stats ? 'active' : 'inactive',
        currentLocation: stats?.location,
        lastUpdate: stats?.lastUpdate,
      } as Vehicle;
    });

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-success text-success-foreground';
      case 'inactive':
        return 'bg-muted text-muted-foreground';
      case 'maintenance':
        return 'bg-warning text-warning-foreground';
      default:
        return 'bg-secondary text-secondary-foreground';
    }
  };

  return (
    <Card className="bg-gradient-card shadow-card border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-foreground">
          <Car className="h-5 w-5" />
          Vehicle Selection
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* All vehicles option */}
        <Button
          onClick={() => onVehicleSelect(undefined)}
          variant={selectedVehicle === undefined ? "default" : "outline"}
          className={`w-full justify-start h-auto p-4 ${
            selectedVehicle === undefined 
              ? "bg-gradient-primary hover:shadow-primary" 
              : ""
          }`}
        >
          <div className="text-left">
            <div className="font-medium">All Vehicles</div>
            <div className="text-sm opacity-75">
              View combined data from {uniqueVehicles.length} vehicles
            </div>
          </div>
        </Button>

        {/* Individual vehicles */}
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {uniqueVehicles.map((vehicle) => {
            const stats = getVehicleStats(vehicle.id);
            const isSelected = selectedVehicle === vehicle.id;
            
            return (
              <Button
                key={vehicle.id}
                onClick={() => onVehicleSelect(vehicle.id)}
                variant={isSelected ? "default" : "outline"}
                className={`w-full justify-start h-auto p-4 ${
                  isSelected 
                    ? "bg-gradient-primary hover:shadow-primary" 
                    : ""
                }`}
              >
                <div className="flex-1 text-left space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{vehicle.name}</span>
                    <Badge className={getStatusColor(vehicle.status)}>
                      {vehicle.status}
                    </Badge>
                  </div>
                  
                  {stats && (
                    <div className="text-xs space-y-1 opacity-75">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          <span>{stats.currentSpeed} km/h</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          <span>{formatTime(stats.lastUpdate)}</span>
                        </div>
                      </div>
                      <div className="text-muted-foreground">
                        {stats.dataPoints} data points • Avg: {stats.avgSpeed} km/h
                      </div>
                    </div>
                  )}
                </div>
              </Button>
            );
          })}
        </div>

        {uniqueVehicles.length === 0 && (
          <div className="text-center text-muted-foreground py-8">
            <Car className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No vehicles found</p>
            <p className="text-sm">Upload telematics data to see vehicles</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};