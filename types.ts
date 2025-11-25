
export enum PetType {
  DOG = 'DOG',
  CAT = 'CAT',
  RABBIT = 'RABBIT',
  TURTLE = 'TURTLE',
  BIRD = 'BIRD',
  FISH = 'FISH',
  HAMSTER = 'HAMSTER',
  SNAIL = 'SNAIL',
  SQUIRREL = 'SQUIRREL'
}

export enum EventType {
  FLAVOR = 'FLAVOR', // Just cute text
  ITEM = 'ITEM',     // Found something
  SOCIAL = 'SOCIAL', // Met another walker
  DANGER = 'DANGER'  // Small negative event (rain, mud)
}

export interface FoodItem {
  id: string;
  name: string;
  cost: number; // Cost in XP
  energy: number;
  happiness: number;
  icon: string;
}

export interface LocalEvent {
  message: string;
  deltaEnergy: number;
  deltaHappiness: number;
  itemFound?: string;
  eventType: 'FLAVOR' | 'ITEM' | 'SOCIAL' | 'DANGER';
}

// Configuration interface for a Pet Species
export interface PetConfig {
  id: PetType;
  label: string; // Display name
  description: string; // Flavor text for selection screen
  personality: string[]; // Traits for AI generation
  iconName?: string; // String reference for raw config
  Icon?: any;     // Lucide Icon Component (Hydrated)
  colorClass: string; // Tailwind text color class for the avatar
  bgClass: string;    // Tailwind bg class for selection/cards
  borderClass: string; // Tailwind border class
  foods: FoodItem[];
  randomEvents?: LocalEvent[]; // Pre-defined events for hybrid generation
}

export interface Pet {
  name: string;
  type: PetType;
  level: number;
  xp: number;
  xpToNextLevel: number;
  energy: number; // 0-100
  maxEnergy: number;
  happiness: number; // 0-100
  items: string[];
}

export interface GameEvent {
  id: string;
  timestamp: number;
  type: EventType;
  message: string;
  deltaEnergy?: number;
  deltaHappiness?: number;
  deltaXp?: number;
  itemFound?: string;
  otherWalkerName?: string; // For social events
  conversation?: string;    // What the other walker said
}

export interface LogEntry {
  id: string;
  text: string;
  type: 'info' | 'event' | 'chat';
  color?: string;
}

// --- Multiplayer Types ---

export enum GameMode {
  LOCAL = 'LOCAL',   // BroadcastChannel (Same Browser)
  ONLINE_HOST = 'ONLINE_HOST', // PeerJS Host
  ONLINE_JOIN = 'ONLINE_JOIN',  // PeerJS Client
  PUBLIC_LOBBY = 'PUBLIC_LOBBY', // Try to be host, fallback to client
  ONLINE_SERVER = 'ONLINE_SERVER' // WebSocket Server
}

export interface RemotePeer {
  id: string;
  name: string;
  petType: PetType;
  level: number;
  isWalking: boolean;
  lastSeen: number;
  lastInteraction?: { emoji: string; timestamp: number }; // Visual reaction
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
}

export enum InteractionType {
  PET = 'PET',
  SNIFF = 'SNIFF',
  WAVE = 'WAVE',
  PLAY = 'PLAY',     // New: Spin/Jump
  NUZZLE = 'NUZZLE', // New: Love
  GIFT = 'GIFT'      // New: Send item
}

export interface GroundMark {
  id: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  type: 'PAW' | 'SMELL' | 'DIG' | 'SLEEP';
  timestamp: number;
  creatorName: string;
}

export interface WorldState {
    timeOfDay: 'MORNING' | 'DAY' | 'DUSK' | 'NIGHT';
    weather: 'CLEAR' | 'RAIN' | 'CLOUDY';
}

// Payload types for P2P
export type NetworkMessage = 
  | { type: 'HEARTBEAT'; payload: RemotePeer } 
  | { type: 'STATE_SYNC'; payload: RemotePeer[] } 
  | { type: 'CHAT'; payload: ChatMessage }
  | { type: 'LEAVE'; payload: { id: string } }
  | { type: 'INTERACT'; payload: { fromId: string; toId: string; type: InteractionType; emoji: string } }
  | { type: 'MARK'; payload: GroundMark }
  | { type: 'GIFT'; payload: { fromId: string; toId: string; itemId: string; itemName: string; itemIcon: string } };
