import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  AlertTriangle, 
  TrendingUp, 
  Zap, 
  Cable, 
  MapPin, 
  Clock,
  Search,
  Download,
  Filter
} from "lucide-react";
import { DetectedEvent } from "@/types/fleet";
import { toast } from "sonner";

interface EventsListProps {
  events: DetectedEvent[];
  selectedVehicle?: string;
  onEventClick?: (event: DetectedEvent) => void;
}

export const EventsList = ({ events, selectedVehicle, onEventClick }: EventsListProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  // Filter events
  const filteredEvents = events
    .filter(event => !selectedVehicle || event.vehicle_id === selectedVehicle)
    .filter(event => {
      if (searchTerm) {
        return event.vehicle_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
               event.event_type.toLowerCase().includes(searchTerm.toLowerCase());
      }
      return true;
    })
    .filter(event => severityFilter === "all" || event.severity === severityFilter)
    .filter(event => typeFilter === "all" || event.event_type === typeFilter)
    .sort((a, b) => b.timestamp_ms - a.timestamp_ms); // Most recent first

  const getEventIcon = (eventType: string) => {
    switch (eventType) {
      case 'overspeeding':
        return <TrendingUp className="h-4 w-4" />;
      case 'harsh_braking':
      case 'sudden_acceleration':
        return <Zap className="h-4 w-4" />;
      case 'cable_removal':
      case 'cable_disconnect':
        return <Cable className="h-4 w-4" />;
      default:
        return <AlertTriangle className="h-4 w-4" />;
    }
  };

  const getEventColor = (eventType: string) => {
    switch (eventType) {
      case 'overspeeding':
        return 'text-destructive';
      case 'harsh_braking':
      case 'sudden_acceleration':
        return 'text-warning';
      case 'cable_removal':
      case 'cable_disconnect':
        return 'text-event-cable';
      default:
        return 'text-muted-foreground';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high':
        return 'bg-destructive text-destructive-foreground';
      case 'medium':
        return 'bg-warning text-warning-foreground';
      case 'low':
        return 'bg-muted text-muted-foreground';
      default:
        return 'bg-secondary text-secondary-foreground';
    }
  };

  const formatEventName = (eventType: string) => {
    return eventType.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return {
      date: date.toLocaleDateString(),
      time: date.toLocaleTimeString(),
    };
  };

  const exportEvents = () => {
    const csvContent = [
      ['Timestamp', 'Vehicle ID', 'Event Type', 'Severity', 'Latitude', 'Longitude', 'Details'],
      ...filteredEvents.map(event => [
        new Date(event.timestamp_ms).toISOString(),
        event.vehicle_id,
        event.event_type,
        event.severity,
        event.location[1].toString(),
        event.location[0].toString(),
        JSON.stringify(event.details),
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `events_${selectedVehicle || 'all'}_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    
    toast.success(`Exported ${filteredEvents.length} events to CSV`);
  };

  const uniqueEventTypes = Array.from(new Set(events.map(e => e.event_type)));

  return (
    <Card className="bg-gradient-card shadow-card border-border">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-foreground">
              <AlertTriangle className="h-5 w-5" />
              Events Log
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              {filteredEvents.length} events detected
            </CardDescription>
          </div>
          <Button
            onClick={exportEvents}
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
            disabled={filteredEvents.length === 0}
          >
            <Download className="h-4 w-4" />
            Export
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Filters */}
        <div className="flex flex-wrap gap-2">
          <div className="flex-1 min-w-48">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search events..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-3 py-2 rounded border border-border bg-card text-card-foreground"
          >
            <option value="all">All Severities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded border border-border bg-card text-card-foreground"
          >
            <option value="all">All Types</option>
            {uniqueEventTypes.map(type => (
              <option key={type} value={type}>
                {formatEventName(type)}
              </option>
            ))}
          </select>
        </div>

        {/* Events list */}
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {filteredEvents.length > 0 ? (
            filteredEvents.map((event) => {
              const timeInfo = formatTime(event.timestamp_ms);
              
              return (
                <div
                  key={event.id}
                  onClick={() => onEventClick?.(event)}
                  className="p-4 rounded-lg border border-border bg-card hover:bg-accent/50 cursor-pointer transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      <div className={`mt-1 ${getEventColor(event.event_type)}`}>
                        {getEventIcon(event.event_type)}
                      </div>
                      
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-foreground">
                            {formatEventName(event.event_type)}
                          </span>
                          <Badge className={getSeverityColor(event.severity)}>
                            {event.severity}
                          </Badge>
                          <Badge variant="outline">
                            {event.vehicle_id}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span>{timeInfo.date} {timeInfo.time}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            <span>
                              {event.location[1].toFixed(4)}, {event.location[0].toFixed(4)}
                            </span>
                          </div>
                          {event.duration_ms && (
                            <span>
                              Duration: {Math.round(event.duration_ms / 1000)}s
                            </span>
                          )}
                        </div>
                        
                        {/* Event-specific details */}
                        {event.details && (
                          <div className="text-xs text-muted-foreground">
                            {event.event_type === 'overspeeding' && (
                              <span>
                                Speed: {event.details.speed} km/h 
                                (Limit: {event.details.speedLimit} km/h, 
                                Excess: +{event.details.excess} km/h)
                              </span>
                            )}
                            {(event.event_type === 'harsh_braking' || event.event_type === 'sudden_acceleration') && (
                              <span>
                                {event.event_type === 'harsh_braking' ? 'Deceleration' : 'Acceleration'}: 
                                {Math.abs(event.details.acceleration).toFixed(1)} m/s²
                                @ {event.details.speed} km/h
                              </span>
                            )}
                            {(event.event_type === 'cable_removal' || event.event_type === 'cable_disconnect') && (
                              <span>
                                Ignition: {event.details.ignition_state ? 'ON' : 'OFF'}, 
                                Dashcam: {event.details.dashcam_state ? 'Connected' : 'Disconnected'}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <AlertTriangle className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No events found</p>
              <p className="text-sm">Try adjusting your filters or upload more data</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};