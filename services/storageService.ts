import { Pet } from '../types';

const STORAGE_KEY = 'pawpaths_save';
const SAVE_VERSION = 1;

interface SaveData {
  pet: Pet;
  savedAt: number;
  version: number;
}

/**
 * Save pet data to localStorage
 */
export const savePetData = (pet: Pet): boolean => {
  try {
    const data: SaveData = {
      pet,
      savedAt: Date.now(),
      version: SAVE_VERSION,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    // Handle quota exceeded or other storage errors
    return false;
  }
};

/**
 * Load pet data from localStorage
 */
export const loadPetData = (): Pet | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const data: SaveData = JSON.parse(raw);

    // Version migration could be added here in the future
    if (data.version !== SAVE_VERSION) {
      // Handle version migration if needed
    }

    return data.pet;
  } catch {
    // Handle corrupted data
    return null;
  }
};

/**
 * Check if a save exists
 */
export const hasSave = (): boolean => {
  return localStorage.getItem(STORAGE_KEY) !== null;
};

/**
 * Delete save data
 */
export const deleteSave = (): void => {
  localStorage.removeItem(STORAGE_KEY);
};

/**
 * Get save metadata without loading full pet data
 */
export const getSaveInfo = (): { savedAt: number; petName: string; petLevel: number } | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const data: SaveData = JSON.parse(raw);
    return {
      savedAt: data.savedAt,
      petName: data.pet.name,
      petLevel: data.pet.level,
    };
  } catch {
    return null;
  }
};
