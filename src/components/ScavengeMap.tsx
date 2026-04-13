import { useGameStore, ScavengeMapLocation } from '../store/gameStore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  MapPin, 
  AlertTriangle, 
  Package, 
  ChevronRight,
  User,
  Clock
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';

export const ScavengeMap = () => {
  const { locations, survivors, missions, startMission } = useGameStore();
  const [selectedLocation, setSelectedLocation] = useState<ScavengeMapLocation | null>(null);
  const [selectedSurvivorId, setSelectedSurvivorId] = useState<string | null>(null);

  const availableSurvivors = survivors.filter(s => s.status === 'idle');

  const handleStartMission = () => {
    if (selectedLocation && selectedSurvivorId) {
      startMission(selectedSurvivorId, selectedLocation.id);
      setSelectedLocation(null);
      setSelectedSurvivorId(null);
    }
  };

  const handleManualScavenge = () => {
    if (selectedLocation && selectedSurvivorId) {
      useGameStore.getState().startMiniGame(selectedSurvivorId, selectedLocation.id);
      setSelectedLocation(null);
      setSelectedSurvivorId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {locations.map((loc) => (
            <Card 
              key={loc.id} 
              className={cn(
                "bg-zinc-900/50 border-zinc-800 hover:border-zinc-600 transition-all cursor-pointer group",
                loc.isCleared && "opacity-50"
              )}
              onClick={() => !loc.isCleared && setSelectedLocation(loc)}
            >
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <Badge variant="outline" className="bg-zinc-800 text-zinc-400 border-zinc-700 uppercase text-[9px] tracking-widest">
                    {loc.type}
                  </Badge>
                  <div className="flex items-center gap-1 text-[10px] font-mono text-zinc-500">
                    <Clock size={10} /> {loc.distance}m
                  </div>
                </div>
                <CardTitle className="text-md font-mono uppercase tracking-tight mt-2 group-hover:text-orange-500 transition-colors">
                  {loc.name}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-xs text-zinc-400">
                      <AlertTriangle size={12} className={cn(
                        loc.risk > 50 ? "text-red-500" : loc.risk > 25 ? "text-orange-500" : "text-yellow-500"
                      )} />
                      Risk: {loc.risk}%
                    </div>
                    <div className="flex gap-2">
                      {Object.keys(loc.lootPotential).map(type => (
                        <div key={type} className="w-2 h-2 rounded-full bg-zinc-700" title={type} />
                      ))}
                    </div>
                  </div>
                  <Button variant="ghost" className="w-full h-8 text-[10px] uppercase font-bold tracking-widest border border-zinc-800 group-hover:bg-zinc-800">
                    Select Location <ChevronRight size={12} className="ml-1" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-6">
        <Card className="bg-zinc-900/50 border-zinc-800">
          <CardHeader>
            <CardTitle className="text-sm uppercase font-mono tracking-widest flex items-center gap-2">
              <Clock size={16} className="text-orange-500" />
              Active Missions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[400px] pr-4">
              <div className="space-y-4">
                {missions.filter(m => m.status === 'active').length === 0 && (
                  <div className="text-center py-8 text-zinc-600 text-xs uppercase font-bold tracking-widest">
                    No active missions
                  </div>
                )}
                {missions.filter(m => m.status === 'active').map((mission) => {
                  const survivor = survivors.find(s => s.id === mission.survivorId);
                  const location = locations.find(l => l.id === mission.locationId);
                  return (
                    <div key={mission.id} className="p-3 bg-zinc-800/50 border border-zinc-700 rounded-lg space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold font-mono uppercase">{survivor?.name}</span>
                        <Badge variant="secondary" className="text-[8px] bg-orange-500/20 text-orange-400 uppercase">Scavenging</Badge>
                      </div>
                      <div className="text-[10px] text-zinc-500 flex items-center gap-1">
                        <MapPin size={10} /> {location?.name}
                      </div>
                      <Progress value={50} className="h-1 bg-zinc-900" />
                    </div>
                  );
                })}

                <Separator className="bg-zinc-800" />
                
                <div className="space-y-2">
                  <h4 className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest">Recent Activity</h4>
                  {missions.filter(m => m.status !== 'active').slice(-5).reverse().map((mission) => {
                    const survivor = survivors.find(s => s.id === mission.survivorId);
                    const location = locations.find(l => l.id === mission.locationId);
                    return (
                      <div key={mission.id} className="text-[10px] flex items-start gap-2 py-1">
                        <div className={cn(
                          "w-1 h-1 rounded-full mt-1.5",
                          mission.status === 'completed' ? "bg-green-500" : "bg-red-500"
                        )} />
                        <div className="flex-1">
                          <span className="text-zinc-300 font-bold">{survivor?.name}</span>
                          <span className="text-zinc-500"> {mission.status === 'completed' ? 'returned from' : 'failed mission at'} </span>
                          <span className="text-zinc-400 italic">{location?.name}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!selectedLocation} onOpenChange={(open) => !open && setSelectedLocation(null)}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
          <DialogHeader>
            <DialogTitle className="uppercase font-mono tracking-tight text-xl">Scavenging Mission</DialogTitle>
            <DialogDescription className="text-zinc-500">
              Select a survivor to send to <span className="text-zinc-300 font-bold">{selectedLocation?.name}</span>.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-1 gap-2">
              {availableSurvivors.length === 0 && (
                <div className="text-center py-4 text-red-500 text-xs uppercase font-bold">
                  No survivors available
                </div>
              )}
              {availableSurvivors.map((survivor) => (
                <div 
                  key={survivor.id}
                  className={cn(
                    "p-3 border rounded-lg cursor-pointer transition-all flex items-center justify-between group",
                    selectedSurvivorId === survivor.id ? "border-orange-500 bg-orange-500/10" : "border-zinc-800 bg-zinc-900 hover:border-zinc-700"
                  )}
                  onClick={() => setSelectedSurvivorId(survivor.id)}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center">
                      <User size={16} className="text-zinc-500" />
                    </div>
                    <div>
                      <div className="text-sm font-bold font-mono uppercase">{survivor.name}</div>
                      <div className="text-[10px] text-zinc-500 uppercase font-bold">
                        Fighting: {survivor.skills.fighting} | Wits: {survivor.skills.wits}
                      </div>
                    </div>
                  </div>
                  <div className="text-xs font-mono text-zinc-500">
                    {survivor.health}% HP
                  </div>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="ghost" onClick={() => setSelectedLocation(null)} className="uppercase text-xs font-bold tracking-widest">Cancel</Button>
            <div className="flex gap-2">
              <Button 
                variant="outline"
                disabled={!selectedSurvivorId} 
                onClick={handleManualScavenge}
                className="border-zinc-700 hover:bg-zinc-800 text-zinc-300 uppercase text-xs font-bold tracking-widest"
              >
                Manual Scavenge
              </Button>
              <Button 
                disabled={!selectedSurvivorId} 
                onClick={handleStartMission}
                className="bg-orange-600 hover:bg-orange-700 text-white uppercase text-xs font-bold tracking-widest"
              >
                Auto Scavenge
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
