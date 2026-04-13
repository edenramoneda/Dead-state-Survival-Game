import { create } from 'zustand';
import { GameState, Resources, Survivor, BaseFacility } from '../types/game';

export interface Mission {
  id: string;
  survivorId: string;
  locationId: string;
  startTime: number;
  duration: number;
  status: 'active' | 'completed' | 'failed';
}

export interface GameLogEntry {
  id: string;
  message: string;
  type: 'info' | 'warning' | 'danger' | 'success';
  timestamp: number;
}

interface GameStore extends GameState {
  missions: Mission[];
  locations: ScavengeMapLocation[];
  logs: GameLogEntry[];
  gameOver: boolean;
  activeMiniGame: {
    survivorId: string;
    locationId: string;
  } | null;
  // Actions
  tick: () => void;
  addResource: (type: keyof Resources, amount: number) => void;
  consumeResource: (type: keyof Resources, amount: number) => boolean;
  addSurvivor: (survivor: Survivor) => void;
  updateSurvivor: (id: string, updates: Partial<Survivor>) => void;
  addFacility: (facility: BaseFacility) => void;
  upgradeFacility: (id: string) => void;
  setPaused: (isPaused: boolean) => void;
  setBaseName: (name: string) => void;
  startMission: (survivorId: string, locationId: string) => void;
  completeMission: (missionId: string) => void;
  addLog: (message: string, type: GameLogEntry['type']) => void;
  resetGame: () => void;
  startMiniGame: (survivorId: string, locationId: string) => void;
  endMiniGame: (results: { success: boolean; loot: Partial<Resources>; damage: number }) => void;
}

export interface ScavengeMapLocation {
  id: string;
  name: string;
  type: 'house' | 'store' | 'pharmacy' | 'gas_station' | 'warehouse';
  distance: number;
  risk: number;
  lootPotential: Partial<Resources>;
  isCleared: boolean;
}

const INITIAL_RESOURCES: Resources = {
  food: 20,
  meds: 10,
  ammo: 15,
  fuel: 5,
  materials: 30,
};

const INITIAL_SURVIVORS: Survivor[] = [
  {
    id: '1',
    name: 'Marcus',
    health: 100,
    maxHealth: 100,
    stamina: 100,
    maxStamina: 100,
    skills: { cardio: 3, wits: 2, fighting: 4, shooting: 2 },
    traits: ['Leader', 'Athletic'],
    status: 'idle',
    inventory: ['Machete'],
  },
  {
    id: '2',
    name: 'Maya',
    health: 90,
    maxHealth: 90,
    stamina: 120,
    maxStamina: 120,
    skills: { cardio: 4, wits: 3, fighting: 2, shooting: 5 },
    traits: ['Eagle Eyed', 'Calm'],
    status: 'idle',
    inventory: ['Pistol'],
  }
];

const INITIAL_LOCATIONS: ScavengeMapLocation[] = [
  { id: 'l1', name: 'Abandoned Suburban House', type: 'house', distance: 10, risk: 15, lootPotential: { food: 10, materials: 5 }, isCleared: false },
  { id: 'l2', name: 'Corner Pharmacy', type: 'pharmacy', distance: 25, risk: 40, lootPotential: { meds: 15 }, isCleared: false },
  { id: 'l3', name: 'Quick-Stop Gas', type: 'gas_station', distance: 15, risk: 30, lootPotential: { fuel: 10, food: 5 }, isCleared: false },
  { id: 'l4', name: 'Big Box Warehouse', type: 'warehouse', distance: 50, risk: 70, lootPotential: { materials: 40, ammo: 10 }, isCleared: false },
];

export const useGameStore = create<GameStore>((set, get) => ({
  day: 1,
  timeOfDay: 800, // 8:00 AM
  resources: INITIAL_RESOURCES,
  survivors: INITIAL_SURVIVORS,
  facilities: [
    { id: 'f1', type: 'storage', level: 1, status: 'active' },
    { id: 'f2', type: 'bedroom', level: 1, status: 'active' },
  ],
  missions: [],
  locations: INITIAL_LOCATIONS,
  logs: [{ id: '1', message: 'Community established. Survival is the only goal.', type: 'info', timestamp: 800 }],
  gameOver: false,
  activeMiniGame: null,
  baseName: 'Home Site',
  morale: 50,
  threatLevel: 10,
  isPaused: false,

  setPaused: (isPaused) => set({ isPaused }),
  setBaseName: (baseName) => set({ baseName }),

  startMiniGame: (survivorId, locationId) => {
    set({ 
      activeMiniGame: { survivorId, locationId },
      isPaused: true,
      survivors: get().survivors.map(s => s.id === survivorId ? { ...s, status: 'scavenging' } : s)
    });
    get().addLog(`Manual scavenging mission started. Good luck.`, 'info');
  },

  endMiniGame: (results) => {
    const state = get();
    if (!state.activeMiniGame) return;

    const { survivorId, locationId } = state.activeMiniGame;
    const survivor = state.survivors.find(s => s.id === survivorId);
    const location = state.locations.find(l => l.id === locationId);

    if (!survivor || !location) return;

    const newResources = { ...state.resources };
    let lootMsg = 'Found: ';
    
    if (results.success) {
      Object.entries(results.loot).forEach(([type, amount]) => {
        newResources[type as keyof Resources] += amount;
        if (amount > 0) lootMsg += `${amount} ${type}, `;
      });
      get().addLog(`${survivor.name} returned from manual scavenge. ${lootMsg}`, 'success');
    } else {
      get().addLog(`${survivor.name} was forced to retreat from ${location.name}.`, 'warning');
    }

    const newHealth = Math.max(0, survivor.health - results.damage);
    if (results.damage > 0) {
      get().addLog(`${survivor.name} took ${Math.round(results.damage)} damage.`, 'danger');
    }
    if (newHealth <= 0) {
      get().addLog(`${survivor.name} has died.`, 'danger');
    }

    set({
      resources: newResources,
      activeMiniGame: null,
      isPaused: false,
      survivors: state.survivors.map(s => s.id === survivorId ? { 
        ...s, 
        status: newHealth <= 0 ? 'dead' : 'idle',
        health: newHealth
      } : s)
    });
  },

  addLog: (message, type) => set((state) => ({
    logs: [...state.logs, { id: Math.random().toString(36).substr(2, 9), message, type, timestamp: state.timeOfDay }].slice(-50)
  })),

  resetGame: () => set({
    day: 1,
    timeOfDay: 800,
    resources: INITIAL_RESOURCES,
    survivors: INITIAL_SURVIVORS,
    facilities: [
      { id: 'f1', type: 'storage', level: 1, status: 'active' },
      { id: 'f2', type: 'bedroom', level: 1, status: 'active' },
    ],
    missions: [],
    logs: [{ id: '1', message: 'Community re-established. Try to survive longer this time.', type: 'info', timestamp: 800 }],
    gameOver: false,
    morale: 50,
    threatLevel: 10,
  }),

  tick: () => {
    const state = get();
    if (state.isPaused || state.gameOver) return;

    let newTime = state.timeOfDay + 10;
    let newDay = state.day;
    let newResources = { ...state.resources };
    let newThreat = state.threatLevel;

    // Check Game Over
    const aliveSurvivors = state.survivors.filter(s => s.status !== 'dead');
    if (aliveSurvivors.length === 0) {
      set({ gameOver: true });
      get().addLog('Everyone is dead. The community has fallen.', 'danger');
      return;
    }

    // Handle Missions
    const activeMissions = state.missions.filter(m => m.status === 'active');
    activeMissions.forEach(mission => {
      if (newTime >= mission.startTime + mission.duration) {
        get().completeMission(mission.id);
      }
    });

    if (newTime >= 2400) {
      newTime = 0;
      newDay += 1;
      
      // Daily consumption
      const survivorCount = aliveSurvivors.length;
      const foodNeeded = survivorCount * 2;
      
      if (newResources.food < foodNeeded) {
        get().addLog(`Starvation! Not enough food for everyone.`, 'warning');
        set({ morale: Math.max(0, state.morale - 10) });
      }
      
      newResources.food = Math.max(0, newResources.food - foodNeeded);
      newResources.meds = Math.max(0, newResources.meds - 1);
      
      // Threat increases over time
      newThreat += 2;
      get().addLog(`Day ${newDay} begins. The world grows more dangerous.`, 'info');
    }

    // Dynamic threat based on time
    const isNight = newTime < 600 || newTime > 2000;

    // Random Events
    if (Math.random() < 0.01) {
      const eventRoll = Math.random() * 100;
      
      // Zombie Siege
      if (eventRoll < state.threatLevel / 2) {
        const damage = Math.floor(Math.random() * state.threatLevel / 2);
        const injuredSurvivor = aliveSurvivors[Math.floor(Math.random() * aliveSurvivors.length)];
        
        if (injuredSurvivor) {
          set({
            survivors: state.survivors.map(s => s.id === injuredSurvivor.id ? { ...s, health: Math.max(0, s.health - damage) } : s),
            morale: Math.max(0, state.morale - 5),
            threatLevel: Math.max(10, state.threatLevel - 10)
          });
          get().addLog(`ZOMBIE SIEGE! ${injuredSurvivor.name} was injured.`, 'danger');
        }
      }

      // Survivor Recruitment
      if (eventRoll > 98 && state.survivors.length < 8) {
        const names = ['Rick', 'Daryl', 'Michonne', 'Glenn', 'Maggie', 'Carol', 'Negan', 'Sasha'];
        const newSurvivor: Survivor = {
          id: Math.random().toString(36).substr(2, 9),
          name: names[Math.floor(Math.random() * names.length)],
          health: 100,
          maxHealth: 100,
          stamina: 100,
          maxStamina: 100,
          skills: {
            cardio: Math.floor(Math.random() * 5) + 1,
            wits: Math.floor(Math.random() * 5) + 1,
            fighting: Math.floor(Math.random() * 5) + 1,
            shooting: Math.floor(Math.random() * 5) + 1,
          },
          traits: ['Newcomer'],
          status: 'idle',
          inventory: [],
        };
        set({ survivors: [...state.survivors, newSurvivor], morale: Math.min(100, state.morale + 10) });
        get().addLog(`NEW SURVIVOR! ${newSurvivor.name} has joined the community.`, 'success');
      }
    }

    set({ 
      timeOfDay: newTime, 
      day: newDay, 
      resources: newResources,
      threatLevel: Math.min(100, state.threatLevel + (isNight ? 0.1 : 0.05))
    });
  },

  startMission: (survivorId, locationId) => {
    const state = get();
    const location = state.locations.find(l => l.id === locationId);
    if (!location) return;

    const mission: Mission = {
      id: Math.random().toString(36).substr(2, 9),
      survivorId,
      locationId,
      startTime: state.timeOfDay,
      duration: location.distance * 10,
      status: 'active',
    };

    set({
      missions: [...state.missions, mission],
      survivors: state.survivors.map(s => s.id === survivorId ? { ...s, status: 'scavenging' } : s)
    });
    get().addLog(`${state.survivors.find(s => s.id === survivorId)?.name} started scavenging at ${location.name}.`, 'info');
  },

  completeMission: (missionId) => {
    const state = get();
    const mission = state.missions.find(m => m.id === missionId);
    if (!mission) return;

    const location = state.locations.find(l => l.id === mission.locationId);
    if (!location) return;

    const survivor = state.survivors.find(s => s.id === mission.survivorId);
    if (!survivor) return;

    const success = Math.random() * 100 > (location.risk - survivor.skills.wits * 5);
    const newResources = { ...state.resources };

    if (success) {
      let lootMsg = 'Found: ';
      Object.entries(location.lootPotential).forEach(([type, amount]) => {
        const loot = Math.floor(amount! * (0.5 + Math.random()));
        newResources[type as keyof Resources] += loot;
        if (loot > 0) lootMsg += `${loot} ${type}, `;
      });
      get().addLog(`${survivor.name} returned from ${location.name}. ${lootMsg}`, 'success');
    } else {
      get().addLog(`${survivor.name} failed to find anything at ${location.name}.`, 'warning');
    }

    const injuryChance = location.risk - survivor.skills.fighting * 5;
    const injured = Math.random() * 100 < injuryChance;
    const newHealth = Math.max(0, survivor.health - (injured ? Math.random() * 30 : 0));

    if (injured) {
      get().addLog(`${survivor.name} was injured during the mission!`, 'danger');
    }
    if (newHealth <= 0) {
      get().addLog(`${survivor.name} has died.`, 'danger');
    }

    set({
      resources: newResources,
      missions: state.missions.map(m => m.id === missionId ? { ...m, status: success ? 'completed' : 'failed' } : m),
      survivors: state.survivors.map(s => s.id === mission.survivorId ? { 
        ...s, 
        status: newHealth <= 0 ? 'dead' : 'idle',
        health: newHealth
      } : s)
    });
  },

  addResource: (type, amount) => set((state) => ({
    resources: { ...state.resources, [type]: state.resources[type] + amount }
  })),

  consumeResource: (type, amount) => {
    const state = get();
    if (state.resources[type] >= amount) {
      set({ resources: { ...state.resources, [type]: state.resources[type] - amount } });
      return true;
    }
    return false;
  },

  addSurvivor: (survivor) => set((state) => ({
    survivors: [...state.survivors, survivor]
  })),

  updateSurvivor: (id, updates) => set((state) => ({
    survivors: state.survivors.map(s => s.id === id ? { ...s, ...updates } : s)
  })),

  addFacility: (facility) => set((state) => ({
    facilities: [...state.facilities, facility]
  })),

  upgradeFacility: (id) => set((state) => ({
    facilities: state.facilities.map(f => f.id === id ? { ...f, level: f.level + 1 } : f)
  })),
}));
