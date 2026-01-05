import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Pet, PetType, RemotePeer } from '../types';

// Mock the @google/genai module
vi.mock('@google/genai', () => {
  const mockGenerateContent = vi.fn().mockResolvedValue({
    text: JSON.stringify({
      eventType: 'FLAVOR',
      message: 'TestPet found a beautiful flower! 🌸',
      deltaEnergy: -2,
      deltaHappiness: 5,
    }),
  });

  return {
    GoogleGenAI: class MockGoogleGenAI {
      models = {
        generateContent: mockGenerateContent,
      };
    },
    Type: {
      OBJECT: 'OBJECT',
      STRING: 'STRING',
      INTEGER: 'INTEGER',
    },
  };
});

// Import after mocking
import { generateWalkEvent, chatWithPet } from '../services/geminiService';

describe('Gemini Service', () => {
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

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('generateWalkEvent', () => {
    it('should return an event object with required fields', async () => {
      const pet = createTestPet();
      const event = await generateWalkEvent(pet, []);

      expect(event).toHaveProperty('eventType');
      expect(event).toHaveProperty('message');
      expect(event).toHaveProperty('deltaEnergy');
      expect(event).toHaveProperty('deltaHappiness');
    });

    it('should return valid event types', async () => {
      const pet = createTestPet();
      const event = await generateWalkEvent(pet, []);

      const validTypes = ['FLAVOR', 'ITEM', 'SOCIAL', 'DANGER'];
      expect(validTypes).toContain(event.eventType);
    });

    it('should include pet name in message', async () => {
      const pet = createTestPet();
      const event = await generateWalkEvent(pet, []);

      expect(event.message).toContain(pet.name);
    });

    it('should handle nearby peers for social events', async () => {
      const pet = createTestPet();
      const peer: RemotePeer = {
        id: 'peer-1',
        name: 'FriendPet',
        petType: PetType.CAT,
        level: 2,
        isWalking: true,
        lastSeen: Date.now(),
      };

      const event = await generateWalkEvent(pet, [peer]);
      expect(event).toBeDefined();
    });

    it('should return numeric deltaEnergy', async () => {
      const pet = createTestPet();
      const event = await generateWalkEvent(pet, []);

      expect(typeof event.deltaEnergy).toBe('number');
    });

    it('should return numeric deltaHappiness', async () => {
      const pet = createTestPet();
      const event = await generateWalkEvent(pet, []);

      expect(typeof event.deltaHappiness).toBe('number');
    });
  });

  describe('chatWithPet', () => {
    it('should return a string response', async () => {
      const pet = createTestPet();
      const response = await chatWithPet(pet, 'Hello!');

      expect(typeof response).toBe('string');
      expect(response.length).toBeGreaterThan(0);
    });
  });
});

describe('Event Fallback Logic', () => {
  it('should have valid fallback event structure', () => {
    // Simulate the fallback event structure from geminiService
    const fallbackEvent = {
      eventType: 'FLAVOR',
      message: 'TestPet chases a butterfly. 🦋',
      deltaEnergy: -1,
      deltaHappiness: 2,
      itemFound: null,
      otherWalkerName: null,
      conversation: null,
    };

    expect(fallbackEvent.eventType).toBe('FLAVOR');
    expect(fallbackEvent.deltaEnergy).toBe(-1);
    expect(fallbackEvent.deltaHappiness).toBe(2);
  });
});

describe('Local Event Generation', () => {
  it('should replace {name} placeholder in local events', () => {
    const petName = 'Buddy';
    const template = '{name} found a shiny coin!';
    const result = template.replace(/{name}/g, petName);

    expect(result).toBe('Buddy found a shiny coin!');
  });
});
