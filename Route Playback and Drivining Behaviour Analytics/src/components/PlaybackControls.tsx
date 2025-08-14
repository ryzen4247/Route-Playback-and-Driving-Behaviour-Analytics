import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Play, Pause, SkipBack, SkipForward, RotateCcw } from "lucide-react";
import { TelematicsData } from "@/types/fleet";

interface PlaybackControlsProps {
  telematicsData: TelematicsData[];
  selectedVehicle?: string;
  onTimeChange: (timestamp: number) => void;
  onPlayStateChange: (isPlaying: boolean) => void;
}

export const PlaybackControls = ({ 
  telematicsData, 
  selectedVehicle, 
  onTimeChange, 
  onPlayStateChange 
}: PlaybackControlsProps) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);

  // Filter data for selected vehicle or use all data
  const filteredData = selectedVehicle 
    ? telematicsData.filter(d => d.vehicle_id === selectedVehicle)
    : telematicsData;

  const minTime = filteredData.length > 0 ? Math.min(...filteredData.map(d => d.timestamp_ms)) : 0;
  const maxTime = filteredData.length > 0 ? Math.max(...filteredData.map(d => d.timestamp_ms)) : 0;
  const duration = maxTime - minTime;

  useEffect(() => {
    if (filteredData.length > 0 && currentTime === 0) {
      setCurrentTime(minTime);
      onTimeChange(minTime);
    }
  }, [filteredData, minTime, currentTime, onTimeChange]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isPlaying && currentTime < maxTime) {
      interval = setInterval(() => {
        setCurrentTime(prev => {
          const next = prev + (1000 * playbackSpeed); // 1 second intervals
          if (next >= maxTime) {
            setIsPlaying(false);
            onPlayStateChange(false);
            return maxTime;
          }
          onTimeChange(next);
          return next;
        });
      }, 100); // Update every 100ms for smooth animation
    }
    
    return () => clearInterval(interval);
  }, [isPlaying, currentTime, maxTime, playbackSpeed, onTimeChange, onPlayStateChange]);

  const handlePlayPause = () => {
    const newPlayState = !isPlaying;
    setIsPlaying(newPlayState);
    onPlayStateChange(newPlayState);
  };

  const handleSliderChange = (value: number[]) => {
    const newTime = value[0];
    setCurrentTime(newTime);
    onTimeChange(newTime);
  };

  const handleSkipBack = () => {
    const newTime = Math.max(minTime, currentTime - 30000); // 30 seconds
    setCurrentTime(newTime);
    onTimeChange(newTime);
  };

  const handleSkipForward = () => {
    const newTime = Math.min(maxTime, currentTime + 30000); // 30 seconds
    setCurrentTime(newTime);
    onTimeChange(newTime);
  };

  const handleReset = () => {
    setCurrentTime(minTime);
    setIsPlaying(false);
    onTimeChange(minTime);
    onPlayStateChange(false);
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  };

  const formatDuration = (ms: number) => {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  if (filteredData.length === 0) {
    return (
      <Card className="bg-gradient-card shadow-card border-border">
        <CardContent className="p-4">
          <div className="text-center text-muted-foreground">
            No data available for playback
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-gradient-card shadow-card border-border">
      <CardContent className="p-4 space-y-4">
        {/* Time slider */}
        <div className="space-y-2">
          <Slider
            value={[currentTime]}
            onValueChange={handleSliderChange}
            min={minTime}
            max={maxTime}
            step={1000}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{formatTime(currentTime)}</span>
            <span>Duration: {formatDuration(duration)}</span>
            <span>{formatTime(maxTime)}</span>
          </div>
        </div>

        {/* Control buttons */}
        <div className="flex items-center justify-center gap-2">
          <Button
            onClick={handleReset}
            variant="outline"
            size="sm"
            className="p-2"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
          
          <Button
            onClick={handleSkipBack}
            variant="outline"
            size="sm"
            className="p-2"
          >
            <SkipBack className="h-4 w-4" />
          </Button>
          
          <Button
            onClick={handlePlayPause}
            className="bg-gradient-primary hover:shadow-primary transition-all duration-300 p-3"
          >
            {isPlaying ? (
              <Pause className="h-5 w-5" />
            ) : (
              <Play className="h-5 w-5" />
            )}
          </Button>
          
          <Button
            onClick={handleSkipForward}
            variant="outline"
            size="sm"
            className="p-2"
          >
            <SkipForward className="h-4 w-4" />
          </Button>

          {/* Playback speed selector */}
          <select
            value={playbackSpeed}
            onChange={(e) => setPlaybackSpeed(Number(e.target.value))}
            className="ml-4 px-2 py-1 rounded border border-border bg-card text-card-foreground text-sm"
          >
            <option value={0.5}>0.5x</option>
            <option value={1}>1x</option>
            <option value={2}>2x</option>
            <option value={5}>5x</option>
            <option value={10}>10x</option>
          </select>
        </div>

        {/* Progress indicator */}
        <div className="text-center text-sm text-muted-foreground">
          Progress: {Math.round(((currentTime - minTime) / duration) * 100)}%
        </div>
      </CardContent>
    </Card>
  );
};