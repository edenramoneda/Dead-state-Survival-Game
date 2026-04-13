import { useEffect, useState } from 'react';
import { useGameStore } from './store/gameStore';
import { ScavengeMap } from './components/ScavengeMap';
import { ScavengeMiniGame } from './components/ScavengeMiniGame';
import { 
  Users, 
  Home, 
  Map as MapIcon, 
  Package, 
  Skull, 
  Clock, 
  Sun, 
  Moon,
  AlertTriangle,
  Zap,
  Heart,
  Shield,
  Crosshair,
  TrendingUp,
  Settings,
  Plus
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';

const ResourceIcon = ({ type }: { type: string }) => {
  switch (type) {
    case 'food': return <div className="w-2 h-2 rounded-full bg-green-500 mr-2" />;
    case 'meds': return <div className="w-2 h-2 rounded-full bg-red-500 mr-2" />;
    case 'ammo': return <div className="w-2 h-2 rounded-full bg-orange-500 mr-2" />;
    case 'fuel': return <div className="w-2 h-2 rounded-full bg-blue-500 mr-2" />;
    case 'materials': return <div className="w-2 h-2 rounded-full bg-yellow-500 mr-2" />;
    default: return null;
  }
};

const GameLog = () => {
  const logs = useGameStore(state => state.logs);
  return (
    <Card className="bg-zinc-900/50 border-zinc-800 h-full">
      <CardHeader className="py-3 px-4 border-b border-zinc-800">
        <CardTitle className="text-xs uppercase font-mono tracking-widest text-zinc-500">Mission Log</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[300px] p-4">
          <div className="space-y-3">
            {logs.slice().reverse().map((log) => (
              <div key={log.id} className="text-[11px] leading-relaxed animate-in fade-in slide-in-from-left-2 duration-300">
                <span className="text-zinc-600 font-mono mr-2">[{log.timestamp}]</span>
                <span className={cn(
                  log.type === 'danger' && "text-red-400 font-bold",
                  log.type === 'warning' && "text-orange-400",
                  log.type === 'success' && "text-green-400",
                  log.type === 'info' && "text-zinc-300"
                )}>
                  {log.message}
                </span>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

export default function App() {
  const game = useGameStore();
  const [activeTab, setActiveTab] = useState('base');
  const [isBuildDialogOpen, setIsBuildDialogOpen] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      game.tick();
    }, 1000);
    return () => clearInterval(interval);
  }, [game.tick]);

  const formatTime = (time: number) => {
    const hours = Math.floor(time / 100);
    const minutes = time % 100;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  };

  const isNight = game.timeOfDay < 600 || game.timeOfDay > 2000;

  const handleBuild = (type: any) => {
    if (game.consumeResource('materials', 20)) {
      game.addFacility({
        id: Math.random().toString(36).substr(2, 9),
        type,
        level: 1,
        status: 'active'
      });
      setIsBuildDialogOpen(false);
      game.addLog(`Constructed new ${type}.`, 'success');
    } else {
      game.addLog(`Not enough materials to build ${type}.`, 'warning');
    }
  };

  return (
    <TooltipProvider>
      <div className={cn(
        "min-h-screen bg-[#0a0a0a] text-zinc-100 font-sans selection:bg-orange-500/30 transition-colors duration-1000 pb-12",
        isNight ? "bg-[#050505]" : "bg-[#0a0a0a]"
      )}>
        <AnimatePresence>
          {game.activeMiniGame && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[200]"
            >
              <ScavengeMiniGame />
            </motion.div>
          )}
          {game.gameOver && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4"
            >
              <div className="max-w-md w-full text-center space-y-8">
                <div className="space-y-2">
                  <Skull size={64} className="text-red-600 mx-auto animate-pulse" />
                  <h2 className="text-5xl font-black uppercase italic font-mono tracking-tighter text-red-600">Community Fallen</h2>
                  <p className="text-zinc-500 uppercase tracking-widest text-xs font-bold">The world belongs to the dead now.</p>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-lg space-y-4">
                  <div className="flex justify-between text-sm font-mono">
                    <span className="text-zinc-500">Days Survived</span>
                    <span className="text-zinc-100">{game.day}</span>
                  </div>
                  <div className="flex justify-between text-sm font-mono">
                    <span className="text-zinc-500">Peak Community</span>
                    <span className="text-zinc-100">{game.survivors.length}</span>
                  </div>
                </div>
                <Button 
                  onClick={() => game.resetGame()}
                  className="w-full bg-red-600 hover:bg-red-700 text-white font-black uppercase tracking-[0.2em] py-8 text-xl"
                >
                  Try Again
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {/* Top Navigation / Stats Bar */}
        <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-md sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="flex flex-col">
                <span className="text-xs font-mono text-zinc-500 uppercase tracking-widest">Day</span>
                <span className="text-xl font-bold font-mono">{game.day}</span>
              </div>
              <Separator orientation="vertical" className="h-8 bg-zinc-800" />
              <div className="flex flex-col">
                <span className="text-xs font-mono text-zinc-500 uppercase tracking-widest flex items-center gap-1">
                  {isNight ? <Moon size={10} className="text-blue-400" /> : <Sun size={10} className="text-yellow-400" />}
                  Time
                </span>
                <span className="text-xl font-bold font-mono">{formatTime(game.timeOfDay)}</span>
              </div>
            </div>

            <div className="flex items-center gap-8">
              {Object.entries(game.resources).map(([type, amount]) => (
                <div key={type}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="flex flex-col items-center cursor-help group">
                        <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-tighter mb-1 group-hover:text-zinc-300 transition-colors">
                          {type}
                        </span>
                        <div className="flex items-center">
                          <ResourceIcon type={type} />
                          <span className="text-lg font-bold font-mono">{amount}</span>
                        </div>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
                      <p className="capitalize">{type} supply level</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-6">
              <div className="flex flex-col items-end">
                <span className="text-xs font-mono text-zinc-500 uppercase tracking-widest flex items-center gap-1">
                  <Skull size={10} className="text-red-500" />
                  Threat
                </span>
                <div className="flex items-center gap-2">
                  <Progress value={game.threatLevel} className="w-24 h-1.5 bg-zinc-800" />
                  <span className={cn(
                    "text-sm font-mono font-bold",
                    game.threatLevel > 70 ? "text-red-500" : game.threatLevel > 40 ? "text-orange-500" : "text-zinc-400"
                  )}>
                    {Math.round(game.threatLevel)}%
                  </span>
                </div>
              </div>
              <Button 
                variant="ghost" 
                size="icon" 
                className="text-zinc-500 hover:text-zinc-100 hover:bg-zinc-800"
                onClick={() => game.setPaused(!game.isPaused)}
              >
                {game.isPaused ? <TrendingUp size={20} /> : <Settings size={20} />}
              </Button>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 py-8">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h1 className="text-3xl font-bold tracking-tight text-zinc-100 uppercase italic font-mono">
                  {game.baseName}
                </h1>
                <p className="text-zinc-500 text-sm flex items-center gap-2">
                  <Heart size={14} className="text-red-500" />
                  Community Morale: <span className="text-zinc-300 font-mono">{game.morale}%</span>
                </p>
              </div>
              <TabsList className="bg-zinc-900 border border-zinc-800 p-1">
                <TabsTrigger value="base" className="data-[state=active]:bg-zinc-800 data-[state=active]:text-zinc-100 uppercase text-xs font-bold tracking-widest px-6">
                  <Home size={14} className="mr-2" /> Base
                </TabsTrigger>
                <TabsTrigger value="community" className="data-[state=active]:bg-zinc-800 data-[state=active]:text-zinc-100 uppercase text-xs font-bold tracking-widest px-6">
                  <Users size={14} className="mr-2" /> Community
                </TabsTrigger>
                <TabsTrigger value="map" className="data-[state=active]:bg-zinc-800 data-[state=active]:text-zinc-100 uppercase text-xs font-bold tracking-widest px-6">
                  <MapIcon size={14} className="mr-2" /> Map
                </TabsTrigger>
                <TabsTrigger value="inventory" className="data-[state=active]:bg-zinc-800 data-[state=active]:text-zinc-100 uppercase text-xs font-bold tracking-widest px-6">
                  <Package size={14} className="mr-2" /> Supply
                </TabsTrigger>
              </TabsList>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <TabsContent value="base" className="mt-0">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {game.facilities.map((facility) => (
                      <Card key={facility.id} className="bg-zinc-900/50 border-zinc-800 hover:border-zinc-700 transition-all group">
                        <CardHeader className="pb-2">
                          <div className="flex justify-between items-start">
                            <Badge variant="outline" className="bg-zinc-800 text-zinc-400 border-zinc-700 uppercase text-[10px] tracking-widest">
                              Level {facility.level}
                            </Badge>
                            <div className="text-zinc-500 group-hover:text-orange-500 transition-colors">
                              {facility.type === 'storage' && <Package size={20} />}
                              {facility.type === 'bedroom' && <Home size={20} />}
                              {facility.type === 'infirmary' && <Heart size={20} />}
                              {facility.type === 'workshop' && <Zap size={20} />}
                              {facility.type === 'garden' && <Sun size={20} />}
                              {facility.type === 'watchtower' && <Shield size={20} />}
                            </div>
                          </div>
                          <CardTitle className="text-lg uppercase font-mono tracking-tight mt-2">{facility.type}</CardTitle>
                          <CardDescription className="text-zinc-500 text-xs">
                            Status: <span className="text-green-500 uppercase font-bold tracking-tighter">{facility.status}</span>
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            <div className="text-xs text-zinc-400 leading-relaxed">
                              {facility.type === 'storage' && "Increases maximum resource capacity for all supplies."}
                              {facility.type === 'bedroom' && "Provides beds for community members. Essential for stamina recovery."}
                              {facility.type === 'infirmary' && "Treats injuries and infections. Increases passive health recovery."}
                              {facility.type === 'workshop' && "Allows crafting of advanced items and weapon repairs."}
                              {facility.type === 'garden' && "Produces a small amount of food daily."}
                              {facility.type === 'watchtower' && "Reduces base threat level and provides early warning for sieges."}
                            </div>
                            <Button 
                              variant="outline" 
                              className="w-full border-zinc-800 hover:bg-zinc-800 text-xs uppercase font-bold tracking-widest"
                              onClick={() => game.upgradeFacility(facility.id)}
                            >
                              Upgrade Facility
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    
                    <Dialog open={isBuildDialogOpen} onOpenChange={setIsBuildDialogOpen}>
                      <DialogTrigger asChild>
                        <Card className="bg-zinc-900/20 border-dashed border-zinc-800 hover:border-zinc-600 transition-all cursor-pointer flex items-center justify-center min-h-[200px] group">
                          <div className="text-center space-y-2">
                            <div className="w-10 h-10 rounded-full border border-zinc-800 flex items-center justify-center mx-auto group-hover:border-zinc-600 group-hover:bg-zinc-800 transition-all">
                              <Plus size={20} className="text-zinc-600 group-hover:text-zinc-300" />
                            </div>
                            <span className="text-xs font-bold uppercase tracking-widest text-zinc-600 group-hover:text-zinc-300">Build New Facility</span>
                          </div>
                        </Card>
                      </DialogTrigger>
                      <DialogContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
                        <DialogHeader>
                          <DialogTitle className="uppercase font-mono tracking-tight">Construct Facility</DialogTitle>
                          <DialogDescription className="text-zinc-500">
                            Select a facility to build. Costs <span className="text-zinc-300 font-bold">20 Materials</span>.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="grid grid-cols-2 gap-4 py-4">
                          {[
                            { type: 'infirmary', icon: Heart, desc: 'Medical treatment' },
                            { type: 'workshop', icon: Zap, desc: 'Crafting & repairs' },
                            { type: 'garden', icon: Sun, desc: 'Food production' },
                            { type: 'watchtower', icon: Shield, desc: 'Threat reduction' },
                          ].map((f) => (
                            <Button 
                              key={f.type}
                              variant="outline" 
                              className="h-auto flex-col items-start p-4 border-zinc-800 hover:border-zinc-600 hover:bg-zinc-800/50"
                              onClick={() => handleBuild(f.type)}
                              disabled={game.resources.materials < 20}
                            >
                              <f.icon size={20} className="mb-2 text-orange-500" />
                              <div className="text-xs font-bold uppercase tracking-widest mb-1">{f.type}</div>
                              <div className="text-[10px] text-zinc-500 lowercase">{f.desc}</div>
                            </Button>
                          ))}
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </TabsContent>

                <TabsContent value="community" className="mt-0">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {game.survivors.map((survivor) => (
                      <Card key={survivor.id} className={cn(
                        "bg-zinc-900/50 border-zinc-800 overflow-hidden transition-opacity",
                        survivor.status === 'dead' && "opacity-40 grayscale"
                      )}>
                        <div className="flex h-full">
                          <div className="w-32 bg-zinc-800 flex items-center justify-center border-r border-zinc-700">
                             <Users size={48} className="text-zinc-600" />
                          </div>
                          <div className="flex-1 p-6 space-y-4">
                            <div className="flex justify-between items-start">
                              <div>
                                <h3 className="text-xl font-bold font-mono uppercase tracking-tight">{survivor.name}</h3>
                                <div className="flex gap-1 mt-1">
                                  {survivor.traits.map(trait => (
                                    <Badge key={trait} variant="secondary" className="bg-zinc-800 text-zinc-400 text-[9px] uppercase px-1.5 py-0">
                                      {trait}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                              <Badge className={cn(
                                "uppercase text-[10px] tracking-widest",
                                survivor.status === 'idle' ? "bg-zinc-800 text-zinc-400" : 
                                survivor.status === 'dead' ? "bg-red-900/50 text-red-500" : "bg-orange-500/20 text-orange-400"
                              )}>
                                {survivor.status}
                              </Badge>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-1.5">
                                <div className="flex justify-between text-[10px] uppercase font-bold text-zinc-500">
                                  <span>Health</span>
                                  <span>{Math.round(survivor.health)}/{survivor.maxHealth}</span>
                                </div>
                                <Progress value={(survivor.health / survivor.maxHealth) * 100} className="h-1 bg-zinc-800" />
                              </div>
                              <div className="space-y-1.5">
                                <div className="flex justify-between text-[10px] uppercase font-bold text-zinc-500">
                                  <span>Stamina</span>
                                  <span>{Math.round(survivor.stamina)}/{survivor.maxStamina}</span>
                                </div>
                                <Progress value={(survivor.stamina / survivor.maxStamina) * 100} className="h-1 bg-zinc-800" />
                              </div>
                            </div>

                            <div className="grid grid-cols-4 gap-2">
                              {Object.entries(survivor.skills).map(([skill, level]) => (
                                <div key={skill} className="text-center p-2 bg-zinc-900 border border-zinc-800 rounded">
                                  <div className="text-[8px] uppercase font-bold text-zinc-600 mb-1">{skill}</div>
                                  <div className="text-sm font-bold font-mono">{level}</div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </TabsContent>

                <TabsContent value="map" className="mt-0">
                   <ScavengeMap />
                </TabsContent>

                <TabsContent value="inventory" className="mt-0">
                  <Card className="bg-zinc-900/50 border-zinc-800">
                    <CardHeader>
                      <CardTitle className="text-lg uppercase font-mono tracking-tight">Supply Locker</CardTitle>
                      <CardDescription>All community weapons, items, and trade goods.</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                        {['Machete', 'Pistol', '9mm Ammo (30)', 'Bandages (5)', 'Snacks (3)', 'Fuel Can'].map((item, i) => (
                          <div key={i} className="aspect-square bg-zinc-800 border border-zinc-700 rounded flex flex-col items-center justify-center p-4 text-center group hover:border-orange-500/50 transition-all cursor-pointer">
                            <Package size={24} className="text-zinc-600 group-hover:text-orange-500 transition-colors mb-2" />
                            <span className="text-[10px] font-bold uppercase tracking-tighter text-zinc-400 group-hover:text-zinc-200">{item}</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </motion.div>
            </AnimatePresence>

            <div className="mt-12">
              <GameLog />
            </div>
          </Tabs>
        </main>

        {/* Footer / Status Bar */}
        <footer className="fixed bottom-0 left-0 right-0 border-t border-zinc-800 bg-zinc-900/80 backdrop-blur-sm h-10 flex items-center px-4 z-50">
          <div className="max-w-7xl mx-auto w-full flex justify-between items-center text-[10px] font-mono uppercase tracking-widest text-zinc-500">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <Shield size={10} className="text-blue-500" />
                Base Secure
              </span>
              <span className="flex items-center gap-1">
                <Users size={10} className="text-zinc-500" />
                {game.survivors.filter(s => s.status !== 'dead').length} Survivors
              </span>
            </div>
            <div className="flex items-center gap-4">
              <span className={cn(
                "flex items-center gap-1",
                isNight ? "text-blue-400" : "text-yellow-400"
              )}>
                {isNight ? "Night Cycle Active" : "Day Cycle Active"}
              </span>
              <span>v0.1.0-alpha</span>
            </div>
          </div>
        </footer>
      </div>
    </TooltipProvider>
  );
}
