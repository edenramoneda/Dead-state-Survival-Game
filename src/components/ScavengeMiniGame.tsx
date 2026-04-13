import React, { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card } from '@/components/ui/card';
import { Skull, Package, Heart, Zap, Shield, User, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';

interface Entity {
  x: number;
  y: number;
  radius: number;
  color: string;
}

interface Player extends Entity {
  health: number;
  speed: number;
}

interface Zombie extends Entity {
  speed: number;
}

interface Loot extends Entity {
  type: string;
  amount: number;
}

export const ScavengeMiniGame = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { activeMiniGame, survivors, locations, endMiniGame } = useGameStore();
  const [gameState, setGameState] = useState<'playing' | 'won' | 'lost'>('playing');
  const [lootCollected, setLootCollected] = useState<Record<string, number>>({});
  const [playerHealth, setPlayerHealth] = useState(100);

  const survivor = survivors.find(s => s.id === activeMiniGame?.survivorId);
  const location = locations.find(l => l.id === activeMiniGame?.locationId);

  const requestRef = useRef<number>(null);
  const playerRef = useRef<Player>({ x: 50, y: 50, radius: 10, color: '#3b82f6', health: 100, speed: 3 });
  const zombiesRef = useRef<Zombie[]>([]);
  const lootsRef = useRef<Loot[]>([]);
  const keysRef = useRef<Record<string, boolean>>({});

  useEffect(() => {
    if (!location) return;

    // Initialize loots
    const loots: Loot[] = [];
    Object.entries(location.lootPotential).forEach(([type, potential]) => {
      for (let i = 0; i < 3; i++) {
        loots.push({
          x: Math.random() * 700 + 50,
          y: Math.random() * 500 + 50,
          radius: 8,
          color: '#eab308',
          type,
          amount: Math.floor(potential! / 3) + 1
        });
      }
    });
    lootsRef.current = loots;

    // Initialize zombies based on risk
    const zombieCount = Math.floor(location.risk / 5) + 2;
    const zombies: Zombie[] = [];
    for (let i = 0; i < zombieCount; i++) {
      zombies.push({
        x: Math.random() * 600 + 200,
        y: Math.random() * 400 + 100,
        radius: 10,
        color: '#ef4444',
        speed: 1 + Math.random() * 1.5
      });
    }
    zombiesRef.current = zombies;

    const handleKeyDown = (e: KeyboardEvent) => keysRef.current[e.key.toLowerCase()] = true;
    const handleKeyUp = (e: KeyboardEvent) => keysRef.current[e.key.toLowerCase()] = false;

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    const update = () => {
      if (gameState !== 'playing') return;

      const player = playerRef.current;
      const zombies = zombiesRef.current;
      const loots = lootsRef.current;

      // Move player
      if (keysRef.current['w'] || keysRef.current['arrowup']) player.y -= player.speed;
      if (keysRef.current['s'] || keysRef.current['arrowdown']) player.y += player.speed;
      if (keysRef.current['a'] || keysRef.current['arrowleft']) player.x -= player.speed;
      if (keysRef.current['d'] || keysRef.current['arrowright']) player.x += player.speed;

      // Constrain player
      player.x = Math.max(player.radius, Math.min(800 - player.radius, player.x));
      player.y = Math.max(player.radius, Math.min(600 - player.radius, player.y));

      // Move zombies
      zombies.forEach(zombie => {
        const dx = player.x - zombie.x;
        const dy = player.y - zombie.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 0) {
          zombie.x += (dx / dist) * zombie.speed;
          zombie.y += (dy / dist) * zombie.speed;
        }

        // Collision with player
        if (dist < player.radius + zombie.radius) {
          player.health -= 0.5;
          setPlayerHealth(prev => Math.max(0, prev - 0.5));
          if (player.health <= 0) {
            setGameState('lost');
          }
        }
      });

      // Loot collection
      lootsRef.current = loots.filter(loot => {
        const dx = player.x - loot.x;
        const dy = player.y - loot.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < player.radius + loot.radius) {
          setLootCollected(prev => ({
            ...prev,
            [loot.type]: (prev[loot.type] || 0) + loot.amount
          }));
          return false;
        }
        return true;
      });

      // Win condition (reach extraction zone at top right)
      if (player.x > 750 && player.y < 50) {
        setGameState('won');
      }

      draw();
      requestRef.current = requestAnimationFrame(update);
    };

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Background grid
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 1;
      for (let i = 0; i < canvas.width; i += 50) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, canvas.height); ctx.stroke();
      }
      for (let i = 0; i < canvas.height; i += 50) {
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(canvas.width, i); ctx.stroke();
      }

      // Extraction zone
      ctx.fillStyle = 'rgba(34, 197, 94, 0.2)';
      ctx.fillRect(750, 0, 50, 50);
      ctx.strokeStyle = '#22c55e';
      ctx.strokeRect(750, 0, 50, 50);
      ctx.fillStyle = '#22c55e';
      ctx.font = '10px monospace';
      ctx.fillText('EXIT', 760, 30);

      // Draw loots
      lootsRef.current.forEach(loot => {
        ctx.fillStyle = loot.color;
        ctx.beginPath();
        ctx.arc(loot.x, loot.y, loot.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 10;
        ctx.shadowColor = loot.color;
      });
      ctx.shadowBlur = 0;

      // Draw zombies
      zombiesRef.current.forEach(zombie => {
        ctx.fillStyle = zombie.color;
        ctx.beginPath();
        ctx.arc(zombie.x, zombie.y, zombie.radius, 0, Math.PI * 2);
        ctx.fill();
        // Eyes
        ctx.fillStyle = 'white';
        ctx.beginPath(); ctx.arc(zombie.x - 3, zombie.y - 2, 2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(zombie.x + 3, zombie.y - 2, 2, 0, Math.PI * 2); ctx.fill();
      });

      // Draw player
      const player = playerRef.current;
      ctx.fillStyle = player.color;
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 2;
      ctx.stroke();
    };

    requestRef.current = requestAnimationFrame(update);

    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [location, gameState]);

  const handleFinish = () => {
    endMiniGame({
      success: gameState === 'won',
      loot: lootCollected,
      damage: 100 - playerHealth
    });
  };

  if (!survivor || !location) return null;

  return (
    <div className="fixed inset-0 z-[200] bg-black flex flex-col items-center justify-center p-4 overflow-hidden font-mono">
      <div className="max-w-4xl w-full space-y-4">
        <div className="flex justify-between items-end">
          <div className="space-y-1">
            <h2 className="text-2xl font-black uppercase italic tracking-tighter text-orange-500">Scavenging: {location.name}</h2>
            <div className="flex items-center gap-4 text-xs text-zinc-500 uppercase font-bold">
              <span className="flex items-center gap-1"><User size={12} /> {survivor.name}</span>
              <span className="flex items-center gap-1 text-red-500"><AlertTriangle size={12} /> Risk: {location.risk}%</span>
            </div>
          </div>
          <div className="text-right space-y-1">
            <div className="text-[10px] uppercase font-bold text-zinc-500">Extraction Point: Top Right</div>
            <div className="text-[10px] uppercase font-bold text-zinc-500">Controls: WASD / ARROWS</div>
          </div>
        </div>

        <div className="relative border-4 border-zinc-800 rounded-lg overflow-hidden bg-zinc-950 shadow-2xl shadow-orange-500/10">
          <canvas 
            ref={canvasRef} 
            width={800} 
            height={600} 
            className="w-full h-auto aspect-[4/3]"
          />

          <AnimatePresence>
            {gameState !== 'playing' && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center"
              >
                <div className="text-center space-y-6 max-w-sm">
                  {gameState === 'won' ? (
                    <>
                      <div className="space-y-2">
                        <Package size={48} className="text-green-500 mx-auto" />
                        <h3 className="text-4xl font-black uppercase italic text-green-500">Extraction Success</h3>
                        <p className="text-zinc-400 text-xs uppercase tracking-widest">You made it out with the supplies.</p>
                      </div>
                      <div className="bg-zinc-900 border border-zinc-800 p-4 rounded text-left space-y-2">
                        <div className="text-[10px] text-zinc-500 uppercase font-bold border-b border-zinc-800 pb-1 mb-2">Loot Secured</div>
                        {Object.entries(lootCollected).length > 0 ? (
                          Object.entries(lootCollected).map(([type, amount]) => (
                            <div key={type} className="flex justify-between text-xs uppercase">
                              <span className="text-zinc-400">{type}</span>
                              <span className="text-green-400 font-bold">+{amount}</span>
                            </div>
                          ))
                        ) : (
                          <div className="text-xs text-zinc-600 italic">No loot collected</div>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="space-y-4">
                      <Skull size={48} className="text-red-500 mx-auto" />
                      <h3 className="text-4xl font-black uppercase italic text-red-500">Mission Failed</h3>
                      <p className="text-zinc-400 text-xs uppercase tracking-widest">The survivor was overwhelmed.</p>
                    </div>
                  )}
                  <Button 
                    onClick={handleFinish}
                    className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold uppercase tracking-widest py-6"
                  >
                    Return to Base
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <Card className="bg-zinc-900 border-zinc-800 p-3">
            <div className="flex justify-between text-[10px] uppercase font-bold text-zinc-500 mb-1">
              <span>Survivor Health</span>
              <span className={cn(playerHealth < 30 ? "text-red-500" : "text-zinc-300")}>{Math.round(playerHealth)}%</span>
            </div>
            <Progress value={playerHealth} className="h-2 bg-zinc-950" />
          </Card>
          <Card className="bg-zinc-900 border-zinc-800 p-3 col-span-2">
            <div className="flex items-center gap-4 h-full">
              <div className="text-[10px] uppercase font-bold text-zinc-500">Collected:</div>
              <div className="flex gap-4">
                {Object.entries(lootCollected).map(([type, amount]) => (
                  <div key={type} className="flex items-center gap-1 text-xs font-bold">
                    <div className="w-2 h-2 rounded-full bg-yellow-500" />
                    <span className="text-zinc-400 uppercase">{type}:</span>
                    <span className="text-zinc-100">{amount}</span>
                  </div>
                ))}
                {Object.entries(lootCollected).length === 0 && <span className="text-zinc-600 text-[10px] italic">No loot yet...</span>}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
