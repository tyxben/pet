import { describe, it, expect } from 'vitest';
import { Pet, PetType, GameMode, InteractionType, GroundMark, NetworkMessage } from '../types';
import { GAME_SETTINGS } from '../config/settings';

describe('Pet Types', () => {
  it('should have all expected pet types', () => {
    expect(Object.values(PetType)).toContain('DOG');
    expect(Object.values(PetType)).toContain('CAT');
    expect(Object.values(PetType)).toContain('RABBIT');
    expect(Object.values(PetType)).toContain('TURTLE');
    expect(Object.values(PetType).length).toBeGreaterThanOrEqual(4);
  });

  it('should have valid game modes', () => {
    expect(GameMode.LOCAL).toBe('LOCAL');
    expect(GameMode.ONLINE_HOST).toBe('ONLINE_HOST');
    expect(GameMode.ONLINE_JOIN).toBe('ONLINE_JOIN');
  });
});

describe('Pet State', () => {
  const createTestPet = (): Pet => ({
    name: 'TestPet',
    type: PetType.DOG,
    level: 1,
    xp: 0,
    xpToNextLevel: 100,
    energy: 100,
    maxEnergy: 100,
    happiness: 80,
    items: [],
  });

  it('should create a valid pet with default values', () => {
    const pet = createTestPet();
    expect(pet.name).toBe('TestPet');
    expect(pet.type).toBe(PetType.DOG);
    expect(pet.level).toBe(1);
    expect(pet.energy).toBe(100);
    expect(pet.happiness).toBe(80);
  });

  it('should calculate energy drain correctly when walking', () => {
    const pet = createTestPet();
    const drainRate = GAME_SETTINGS.ENERGY_DRAIN_WALKING;
    const newEnergy = Math.max(0, pet.energy - drainRate);
    expect(newEnergy).toBeLessThan(pet.energy);
    expect(newEnergy).toBeGreaterThanOrEqual(0);
  });

  it('should calculate energy regen correctly when idle', () => {
    const pet = createTestPet();
    pet.energy = 50;
    const regenRate = GAME_SETTINGS.ENERGY_REGEN_IDLE;
    const newEnergy = Math.min(pet.maxEnergy, pet.energy + regenRate);
    expect(newEnergy).toBeGreaterThan(pet.energy);
    expect(newEnergy).toBeLessThanOrEqual(pet.maxEnergy);
  });

  it('should not exceed max energy', () => {
    const pet = createTestPet();
    pet.energy = 99;
    const regenRate = GAME_SETTINGS.ENERGY_REGEN_IDLE;
    const newEnergy = Math.min(pet.maxEnergy, pet.energy + regenRate);
    expect(newEnergy).toBeLessThanOrEqual(pet.maxEnergy);
  });

  it('should not go below 0 energy', () => {
    const pet = createTestPet();
    pet.energy = 1;
    const drainRate = GAME_SETTINGS.ENERGY_DRAIN_WALKING;
    const newEnergy = Math.max(0, pet.energy - drainRate);
    expect(newEnergy).toBeGreaterThanOrEqual(0);
  });
});

describe('Ground Marks', () => {
  it('should create valid ground marks', () => {
    const mark: GroundMark = {
      id: 'test-id',
      x: 50,
      y: 50,
      type: 'PAW',
      timestamp: Date.now(),
      creatorName: 'TestPet',
    };

    expect(mark.type).toBe('PAW');
    expect(mark.x).toBeGreaterThanOrEqual(0);
    expect(mark.x).toBeLessThanOrEqual(100);
  });

  it('should support all mark types', () => {
    const markTypes: GroundMark['type'][] = ['PAW', 'SMELL', 'DIG', 'SLEEP'];
    markTypes.forEach((type) => {
      const mark: GroundMark = {
        id: 'test',
        x: 50,
        y: 50,
        type,
        timestamp: Date.now(),
        creatorName: 'Test',
      };
      expect(mark.type).toBe(type);
    });
  });
});

describe('Network Messages', () => {
  it('should create valid heartbeat message', () => {
    const msg: NetworkMessage = {
      type: 'HEARTBEAT',
      payload: {
        id: 'player-1',
        name: 'TestPet',
        petType: PetType.DOG,
        level: 1,
        isWalking: true,
        lastSeen: Date.now(),
      },
    };

    expect(msg.type).toBe('HEARTBEAT');
    expect(msg.payload.id).toBe('player-1');
  });

  it('should create valid mark message', () => {
    const msg: NetworkMessage = {
      type: 'MARK',
      payload: {
        id: 'mark-1',
        x: 50,
        y: 50,
        type: 'PAW',
        timestamp: Date.now(),
        creatorName: 'TestPet',
      },
    };

    expect(msg.type).toBe('MARK');
    expect(msg.payload.type).toBe('PAW');
  });
});

describe('Game Settings', () => {
  it('should have valid tick rate', () => {
    expect(GAME_SETTINGS.TICK_RATE_MS).toBeGreaterThan(0);
    expect(GAME_SETTINGS.TICK_RATE_MS).toBeLessThanOrEqual(10000);
  });

  it('should have valid energy settings', () => {
    expect(GAME_SETTINGS.ENERGY_DRAIN_WALKING).toBeGreaterThan(0);
    expect(GAME_SETTINGS.ENERGY_REGEN_IDLE).toBeGreaterThan(0);
  });

  it('should have valid XP settings', () => {
    expect(GAME_SETTINGS.XP_PER_TICK_WALKING).toBeGreaterThan(0);
  });

  it('should have valid event chance', () => {
    expect(GAME_SETTINGS.EVENT_CHANCE).toBeGreaterThan(0);
    expect(GAME_SETTINGS.EVENT_CHANCE).toBeLessThanOrEqual(1);
  });
});

describe('Interaction Types', () => {
  it('should have all interaction types defined', () => {
    expect(InteractionType.PET).toBe('PET');
    expect(InteractionType.SNIFF).toBe('SNIFF');
    expect(InteractionType.WAVE).toBe('WAVE');
    expect(InteractionType.PLAY).toBe('PLAY');
    expect(InteractionType.NUZZLE).toBe('NUZZLE');
    expect(InteractionType.GIFT).toBe('GIFT');
  });
});
