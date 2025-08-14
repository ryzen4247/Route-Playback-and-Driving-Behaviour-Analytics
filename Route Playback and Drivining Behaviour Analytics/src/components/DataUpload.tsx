import { useState, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Upload, FileText, CheckCircle, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import Papa from "papaparse";
import { TelematicsData, GroundTruthEvent } from "@/types/fleet";

interface DataUploadProps {
  onTelematicsData: (data: TelematicsData[]) => void;
  onGroundTruthEvents: (events: GroundTruthEvent[]) => void;
}

export const DataUpload = ({ onTelematicsData, onGroundTruthEvents }: DataUploadProps) => {
  const [telematicsFile, setTelematicsFile] = useState<File | null>(null);
  const [eventsFile, setEventsFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const telematicsInputRef = useRef<HTMLInputElement>(null);
  const eventsInputRef = useRef<HTMLInputElement>(null);

  const generateSampleData = () => {
    setIsProcessing(true);
    
    // Generate sample telematics data
    const sampleTelematics: TelematicsData[] = [];
    const startTime = Date.now() - 3600000; // 1 hour ago
    const vehicles = ['VH001', 'VH002', 'VH003'];
    
    vehicles.forEach((vehicleId, vehicleIndex) => {
      for (let i = 0; i < 300; i++) {
        const timestamp = startTime + (i * 12000); // Every 12 seconds
        const baseLatOffset = vehicleIndex * 0.01;
        const baseLonOffset = vehicleIndex * 0.015;
        
        // Simulate route with some randomness
        const progress = i / 300;
        const lat = 40.7128 + baseLatOffset + (progress * 0.05) + (Math.random() - 0.5) * 0.002;
        const lon = -74.0060 + baseLonOffset + (progress * 0.08) + (Math.random() - 0.5) * 0.002;
        
        // Vary speed realistically
        let speed = 30 + Math.sin(progress * Math.PI * 4) * 20 + (Math.random() - 0.5) * 10;
        speed = Math.max(0, Math.min(120, speed));
        
        // Calculate acceleration
        const prevSpeed = i > 0 ? sampleTelematics[sampleTelematics.length - 1].speed_kmph : speed;
        const accel = (speed - prevSpeed) / 3.33; // Convert to m/s²
        
        sampleTelematics.push({
          timestamp_ms: timestamp,
          vehicle_id: vehicleId,
          lat,
          lon,
          speed_kmph: Math.round(speed * 10) / 10,
          accel_mps2: Math.round(accel * 100) / 100,
          ignition_on: Math.random() > 0.05 ? 1 : 0, // 95% on
          dashcam_5v: Math.random() > 0.02 ? 1 : 0, // 98% on
        });
      }
    });

    // Generate sample events
    const sampleEvents: GroundTruthEvent[] = [
      {
        vehicle_id: 'VH001',
        event_type: 'overspeeding',
        start_ts_ms: startTime + 600000,
        end_ts_ms: startTime + 780000,
      },
      {
        vehicle_id: 'VH002',
        event_type: 'overspeeding',
        start_ts_ms: startTime + 1200000,
        end_ts_ms: startTime + 1320000,
      },
      {
        vehicle_id: 'VH003',
        event_type: 'overspeeding',
        start_ts_ms: startTime + 2100000,
        end_ts_ms: startTime + 2400000,
      },
    ];

    setTimeout(() => {
      onTelematicsData(sampleTelematics);
      onGroundTruthEvents(sampleEvents);
      setIsProcessing(false);
      toast.success(`Generated ${sampleTelematics.length} telematics records and ${sampleEvents.length} ground truth events!`);
    }, 1000);
  };

  const handleFileUpload = (file: File, type: 'telematics' | 'events') => {
    if (!file.name.endsWith('.csv')) {
      toast.error('Please upload a CSV file');
      return;
    }

    setIsProcessing(true);

    Papa.parse(file, {
      header: true,
      complete: (results) => {
        try {
          if (type === 'telematics') {
            const data = results.data as any[];
            const telematicsData: TelematicsData[] = data
              .filter(row => row.timestamp_ms && row.vehicle_id && row.lat && row.lon)
              .map(row => ({
                timestamp_ms: parseInt(row.timestamp_ms),
                vehicle_id: row.vehicle_id,
                lat: parseFloat(row.lat),
                lon: parseFloat(row.lon),
                speed_kmph: parseFloat(row.speed_kmph) || 0,
                accel_mps2: parseFloat(row.accel_mps2),
                ignition_on: parseInt(row.ignition_on) as 0 | 1,
                dashcam_5v: parseInt(row.dashcam_5v) as 0 | 1,
              }));
            
            onTelematicsData(telematicsData);
            toast.success(`Loaded ${telematicsData.length} telematics records!`);
          } else {
            const data = results.data as any[];
            const eventsData: GroundTruthEvent[] = data
              .filter(row => row.vehicle_id && row.event_type && row.start_ts_ms)
              .map(row => ({
                vehicle_id: row.vehicle_id,
                event_type: row.event_type,
                start_ts_ms: parseInt(row.start_ts_ms),
                end_ts_ms: parseInt(row.end_ts_ms),
              }));
            
            onGroundTruthEvents(eventsData);
            toast.success(`Loaded ${eventsData.length} ground truth events!`);
          }
        } catch (error) {
          toast.error('Error parsing CSV file. Please check the format.');
          console.error('CSV parsing error:', error);
        } finally {
          setIsProcessing(false);
        }
      },
      error: (error) => {
        toast.error('Error reading file');
        console.error('File reading error:', error);
        setIsProcessing(false);
      }
    });
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card className="bg-gradient-card shadow-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground">
            <FileText className="h-5 w-5" />
            Telematics Data
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Upload CSV with vehicle GPS and sensor data
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
            <input
              ref={telematicsInputRef}
              type="file"
              accept=".csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setTelematicsFile(file);
                  handleFileUpload(file, 'telematics');
                }
              }}
              className="hidden"
            />
            
            {telematicsFile ? (
              <div className="flex items-center justify-center gap-2 text-success">
                <CheckCircle className="h-5 w-5" />
                <span className="text-sm">{telematicsFile.name}</span>
              </div>
            ) : (
              <div className="space-y-2">
                <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Drop your telematics CSV here or click to browse
                </p>
              </div>
            )}
          </div>
          
          <Button
            onClick={() => telematicsInputRef.current?.click()}
            variant="outline"
            className="w-full"
            disabled={isProcessing}
          >
            Choose File
          </Button>

          <div className="text-xs text-muted-foreground">
            Expected format: timestamp_ms, vehicle_id, lat, lon, speed_kmph, accel_mps2, ignition_on, dashcam_5v
          </div>
        </CardContent>
      </Card>

      <Card className="bg-gradient-card shadow-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground">
            <AlertCircle className="h-5 w-5" />
            Ground Truth Events
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Upload CSV with known events for validation (optional)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
            <input
              ref={eventsInputRef}
              type="file"
              accept=".csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setEventsFile(file);
                  handleFileUpload(file, 'events');
                }
              }}
              className="hidden"
            />
            
            {eventsFile ? (
              <div className="flex items-center justify-center gap-2 text-success">
                <CheckCircle className="h-5 w-5" />
                <span className="text-sm">{eventsFile.name}</span>
              </div>
            ) : (
              <div className="space-y-2">
                <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Drop your events CSV here or click to browse
                </p>
              </div>
            )}
          </div>
          
          <Button
            onClick={() => eventsInputRef.current?.click()}
            variant="outline"
            className="w-full"
            disabled={isProcessing}
          >
            Choose File
          </Button>

          <div className="text-xs text-muted-foreground">
            Expected format: vehicle_id, event_type, start_ts_ms, end_ts_ms
          </div>
        </CardContent>
      </Card>

      <div className="md:col-span-2">
        <Card className="bg-gradient-card shadow-card border-border">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <h3 className="text-lg font-semibold text-foreground">No data to upload?</h3>
              <p className="text-muted-foreground">Generate sample data to explore the dashboard features</p>
              <Button
                onClick={generateSampleData}
                disabled={isProcessing}
                className="bg-gradient-primary hover:shadow-primary transition-all duration-300"
              >
                {isProcessing ? 'Generating...' : 'Generate Sample Data'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};