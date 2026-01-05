import { describe, it, expect, beforeEach } from 'vitest';
import { Pet, PetType } from '../types';

// Storage key constant (same as in storage service)
const STORAGE_KEY = 'pawpaths_save';

// Mock storage service functions for testing
const savePetData = (pet: Pet): void => {
  const data = {
    pet,
    savedAt: Date.now(),
    version: 1,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
};

const loadPetData = (): Pet | null => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;

  try {
    const data = JSON.parse(raw);
    return data.pet;
  } catch {
    return null;
  }
};

const deleteSave = (): void => {
  localStorage.removeItem(STORAGE_KEY);
};

const hasSave = (): boolean => {
  return localStorage.getItem(STORAGE_KEY) !== null;
};

describe('Persistence Service', () => {
  const createTestPet = (): Pet => ({
    name: 'TestPet',
    type: PetType.DOG,
    level: 5,
    xp: 250,
    xpToNextLevel: 500,
    energy: 75,
    maxEnergy: 100,
    happiness: 90,
    items: ['bone', 'ball'],
  });

  beforeEach(() => {
    localStorage.clear();
  });

  describe('savePetData', () => {
    it('should save pet data to localStorage', () => {
      const pet = createTestPet();
      savePetData(pet);

      const raw = localStorage.getItem(STORAGE_KEY);
      expect(raw).not.toBeNull();
    });

    it('should save all pet properties', () => {
      const pet = createTestPet();
      savePetData(pet);

      const loaded = loadPetData();
      expect(loaded?.name).toBe(pet.name);
      expect(loaded?.type).toBe(pet.type);
      expect(loaded?.level).toBe(pet.level);
      expect(loaded?.xp).toBe(pet.xp);
      expect(loaded?.energy).toBe(pet.energy);
      expect(loaded?.happiness).toBe(pet.happiness);
      expect(loaded?.items).toEqual(pet.items);
    });
  });

  describe('loadPetData', () => {
    it('should return null if no save exists', () => {
      const loaded = loadPetData();
      expect(loaded).toBeNull();
    });

    it('should load saved pet data', () => {
      const pet = createTestPet();
      savePetData(pet);

      const loaded = loadPetData();
      expect(loaded).not.toBeNull();
      expect(loaded?.name).toBe(pet.name);
    });

    it('should handle corrupted data gracefully', () => {
      localStorage.setItem(STORAGE_KEY, 'invalid json');
      const loaded = loadPetData();
      expect(loaded).toBeNull();
    });
  });

  describe('deleteSave', () => {
    it('should remove save data', () => {
      const pet = createTestPet();
      savePetData(pet);

      expect(hasSave()).toBe(true);
      deleteSave();
      expect(hasSave()).toBe(false);
    });
  });

  describe('hasSave', () => {
    it('should return false when no save exists', () => {
      expect(hasSave()).toBe(false);
    });

    it('should return true when save exists', () => {
      const pet = createTestPet();
      savePetData(pet);
      expect(hasSave()).toBe(true);
    });
  });

  describe('Data Integrity', () => {
    it('should preserve item array correctly', () => {
      const pet = createTestPet();
      pet.items = ['bone', 'ball', 'treat'];
      savePetData(pet);

      const loaded = loadPetData();
      expect(loaded?.items).toHaveLength(3);
      expect(loaded?.items).toContain('bone');
      expect(loaded?.items).toContain('ball');
      expect(loaded?.items).toContain('treat');
    });

    it('should handle empty items array', () => {
      const pet = createTestPet();
      pet.items = [];
      savePetData(pet);

      const loaded = loadPetData();
      expect(loaded?.items).toHaveLength(0);
    });

    it('should handle special characters in pet name', () => {
      const pet = createTestPet();
      pet.name = '小花 🌸';
      savePetData(pet);

      const loaded = loadPetData();
      expect(loaded?.name).toBe('小花 🌸');
    });
  });
});
