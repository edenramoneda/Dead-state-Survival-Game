export type ResourceType = 'food' | 'meds' | 'ammo' | 'fuel' | 'materials';

export interface Resources {
  food: number;
  meds: number;
  ammo: number;
  fuel: number;
  materials: number;
}

export interface Survivor {
  id: string;
  name: string;
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  skills: {
    cardio: number;
    wits: number;
    fighting: number;
    shooting: number;
    specialty?: string;
  };
  traits: string[];
  status: 'idle' | 'scavenging' | 'resting' | 'guarding' | 'dead';
  inventory: string[];
}

export interface BaseFacility {
  id: string;
  type: 'infirmary' | 'workshop' | 'garden' | 'watchtower' | 'bedroom' | 'storage';
  level: number;
  status: 'active' | 'upgrading' | 'damaged';
  upgradeTimeRemaining?: number;
}

export interface GameState {
  day: number;
  timeOfDay: number; // 0 to 2400
  resources: Resources;
  survivors: Survivor[];
  facilities: BaseFacility[];
  baseName: string;
  morale: number;
  threatLevel: number;
  isPaused: boolean;
}

export interface ScavengeLocation {
  id: string;
  name: string;
  type: 'house' | 'store' | 'pharmacy' | 'gas_station' | 'warehouse';
  distance: number;
  risk: number;
  lootPotential: Partial<Resources>;
  isCleared: boolean;
}
