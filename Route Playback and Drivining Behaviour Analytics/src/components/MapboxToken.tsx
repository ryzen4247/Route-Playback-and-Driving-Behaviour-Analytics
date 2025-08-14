import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MapPin, ExternalLink } from "lucide-react";
import { toast } from "sonner";

interface MapboxTokenProps {
  onTokenSet: (token: string) => void;
  currentToken?: string;
}

export const MapboxToken = ({ onTokenSet, currentToken }: MapboxTokenProps) => {
  const [token, setToken] = useState(currentToken || "");

  const handleSaveToken = () => {
    if (!token.trim()) {
      toast.error("Please enter a valid Mapbox token");
      return;
    }
    
    if (!token.startsWith('pk.')) {
      toast.error("Invalid Mapbox token format. Token should start with 'pk.'");
      return;
    }

    localStorage.setItem('mapbox_token', token);
    onTokenSet(token);
    toast.success("Mapbox token saved successfully!");
  };

  return (
    <Card className="bg-gradient-card shadow-card border-border">
      <CardHeader className="text-center space-y-4">
        <div className="mx-auto w-12 h-12 bg-gradient-primary rounded-xl flex items-center justify-center">
          <MapPin className="h-6 w-6 text-primary-foreground" />
        </div>
        <CardTitle className="text-xl text-foreground">Configure Mapbox</CardTitle>
        <CardDescription className="text-muted-foreground">
          Enter your Mapbox public token to enable interactive maps and route visualization
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <label htmlFor="mapbox-token" className="text-sm font-medium text-foreground">
            Mapbox Public Token
          </label>
          <Input
            id="mapbox-token"
            type="text"
            placeholder="pk.eyJ1IjoieW91ci11c2VybmFtZSIsImEiOiJjbGZqbDJ..."
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="font-mono text-sm"
          />
        </div>
        
        <div className="flex flex-col sm:flex-row gap-2">
          <Button
            onClick={handleSaveToken}
            className="flex-1 bg-gradient-primary hover:shadow-primary transition-all duration-300"
          >
            Save Token
          </Button>
          <Button
            variant="outline"
            onClick={() => window.open('https://account.mapbox.com/access-tokens/', '_blank')}
            className="flex items-center gap-2"
          >
            Get Token
            <ExternalLink className="h-4 w-4" />
          </Button>
        </div>

        <div className="mt-6 p-4 bg-muted rounded-lg">
          <h4 className="text-sm font-medium text-foreground mb-2">How to get your token:</h4>
          <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
            <li>Visit <a href="https://mapbox.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">mapbox.com</a></li>
            <li>Create an account or sign in</li>
            <li>Go to your Account page</li>
            <li>Find the "Access tokens" section</li>
            <li>Copy your "Default public token"</li>
          </ol>
        </div>
      </CardContent>
    </Card>
  );
};