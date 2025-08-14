import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Activity, 
  TrendingUp, 
  AlertTriangle, 
  Zap, 
  Cable, 
  Clock,
  MapPin,
  Gauge
} from "lucide-react";
import { TelematicsData, DetectedEvent } from "@/types/fleet";
import { calculateTripMetrics } from "@/utils/eventDetection";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

interface AnalyticsDashboardProps {
  telematicsData: TelematicsData[];
  events: DetectedEvent[];
  selectedVehicle?: string;
}

export const AnalyticsDashboard = ({ telematicsData, events, selectedVehicle }: AnalyticsDashboardProps) => {
  // Filter data by selected vehicle
  const filteredData = selectedVehicle 
    ? telematicsData.filter(d => d.vehicle_id === selectedVehicle)
    : telematicsData;
  
  const filteredEvents = selectedVehicle 
    ? events.filter(e => e.vehicle_id === selectedVehicle)
    : events;

  // Calculate metrics
  const metrics = calculateTripMetrics(filteredData, filteredEvents);
  
  // Event statistics
  const eventStats = {
    overspeeding: filteredEvents.filter(e => e.event_type === 'overspeeding').length,
    harsh_braking: filteredEvents.filter(e => e.event_type === 'harsh_braking').length,
    sudden_acceleration: filteredEvents.filter(e => e.event_type === 'sudden_acceleration').length,
    cable_events: filteredEvents.filter(e => e.event_type === 'cable_removal' || e.event_type === 'cable_disconnect').length,
  };

  const totalEvents = Object.values(eventStats).reduce((sum, count) => sum + count, 0);

  // Safety score calculation (0-100)
  const safetyScore = filteredData.length > 0 
    ? Math.max(0, 100 - (totalEvents / filteredData.length) * 1000)
    : 0;

  // Chart data
  const eventChartData = [
    { name: 'Overspeeding', count: eventStats.overspeeding, color: '#ef4444' },
    { name: 'Harsh Braking', count: eventStats.harsh_braking, color: '#f59e0b' },
    { name: 'Sudden Acceleration', count: eventStats.sudden_acceleration, color: '#f59e0b' },
    { name: 'Cable Issues', count: eventStats.cable_events, color: '#8b5cf6' },
  ].filter(item => item.count > 0);

  const speedDistribution = filteredData.reduce((acc, point) => {
    const speedRange = Math.floor(point.speed_kmph / 10) * 10;
    const key = `${speedRange}-${speedRange + 10}`;
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const speedChartData = Object.entries(speedDistribution).map(([range, count]) => ({
    range,
    count,
  }));

  const formatDuration = (ms: number) => {
    const hours = Math.floor(ms / 3600000);
    const minutes = Math.floor((ms % 3600000) / 60000);
    return `${hours}h ${minutes}m`;
  };

  const getSafetyColor = (score: number) => {
    if (score >= 80) return 'text-success';
    if (score >= 60) return 'text-warning';
    return 'text-destructive';
  };

  const getSafetyBadge = (score: number) => {
    if (score >= 80) return { text: 'Excellent', variant: 'default' as const };
    if (score >= 60) return { text: 'Good', variant: 'secondary' as const };
    if (score >= 40) return { text: 'Fair', variant: 'destructive' as const };
    return { text: 'Poor', variant: 'destructive' as const };
  };

  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-gradient-card shadow-card border-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Average Speed
            </CardTitle>
            <Gauge className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {metrics.avg_speed_kmph} km/h
            </div>
            <p className="text-xs text-muted-foreground">
              Over {metrics.distance_km} km
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-card shadow-card border-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Distance
            </CardTitle>
            <MapPin className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {metrics.distance_km} km
            </div>
            <p className="text-xs text-muted-foreground">
              Duration: {formatDuration(metrics.duration_ms)}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-card shadow-card border-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Safety Score
            </CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${getSafetyColor(safetyScore)}`}>
              {Math.round(safetyScore)}%
            </div>
            <div className="flex items-center gap-2 mt-1">
              <Progress value={safetyScore} className="flex-1" />
              <Badge variant={getSafetyBadge(safetyScore).variant}>
                {getSafetyBadge(safetyScore).text}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-card shadow-card border-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Events
            </CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {totalEvents}
            </div>
            <p className="text-xs text-muted-foreground">
              Across {filteredData.length} data points
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Event Breakdown */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="bg-gradient-card shadow-card border-border">
          <CardHeader>
            <CardTitle className="text-foreground">Event Breakdown</CardTitle>
            <CardDescription className="text-muted-foreground">
              Distribution of detected events
            </CardDescription>
          </CardHeader>
          <CardContent>
            {eventChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={eventChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="count"
                  >
                    {eventChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center text-muted-foreground">
                No events detected
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-gradient-card shadow-card border-border">
          <CardHeader>
            <CardTitle className="text-foreground">Speed Distribution</CardTitle>
            <CardDescription className="text-muted-foreground">
              Frequency of speed ranges (km/h)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {speedChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={speedChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="range" 
                    tick={{ fill: 'hsl(var(--muted-foreground))' }}
                    axisLine={{ stroke: 'hsl(var(--border))' }}
                  />
                  <YAxis 
                    tick={{ fill: 'hsl(var(--muted-foreground))' }}
                    axisLine={{ stroke: 'hsl(var(--border))' }}
                  />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      color: 'hsl(var(--card-foreground))'
                    }}
                  />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center text-muted-foreground">
                No speed data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Event Details */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-gradient-card shadow-card border-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Overspeeding
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              {eventStats.overspeeding}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-card shadow-card border-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Harsh Braking
            </CardTitle>
            <AlertTriangle className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-warning">
              {eventStats.harsh_braking}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-card shadow-card border-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Sudden Acceleration
            </CardTitle>
            <Zap className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-warning">
              {eventStats.sudden_acceleration}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-card shadow-card border-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Cable Issues
            </CardTitle>
            <Cable className="h-4 w-4 text-event-cable" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-event-cable">
              {eventStats.cable_events}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};