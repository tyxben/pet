
import { GoogleGenAI, Type } from "@google/genai";
import { Pet, RemotePeer } from '../types';
import { PET_DATA } from '../petData';

// Use Vite's standard environment variable access (VITE_ prefix required for client-side)
// Note: This API key is client-side only. Use Gemini's API key restrictions for security.
const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

// Schema for the generated event. Note: Type.OBJECT must not be empty.
const eventSchema = {
  type: Type.OBJECT,
  properties: {
    eventType: {
      type: Type.STRING,
      enum: ['FLAVOR', 'ITEM', 'SOCIAL', 'DANGER'],
      description: "The category of the event."
    },
    message: {
      type: Type.STRING,
      description: "A short, engaging 1-sentence description of what happened. Use emojis."
    },
    deltaEnergy: {
      type: Type.INTEGER,
      description: "Change in energy (-10 to 10). Negative for tiring events, positive for resting/snacks."
    },
    deltaHappiness: {
      type: Type.INTEGER,
      description: "Change in happiness (-5 to 15)."
    },
    itemFound: {
      type: Type.STRING,
      description: "Name of an item found, if any. Leave empty or omit if none."
    },
    otherWalkerName: {
      type: Type.STRING,
      description: "Name of the other person/pet met, if SOCIAL event. Leave empty or omit otherwise."
    },
    conversation: {
      type: Type.STRING,
      description: "A short greeting from the other walker, if SOCIAL event. Leave empty or omit otherwise."
    }
  },
  required: ["eventType", "message", "deltaEnergy", "deltaHappiness"],
};

export const chatWithPet = async (pet: Pet, userMessage: string): Promise<string> => {
    // Check for presence of API key before making a request.
    if (!ai) return "...";

    const config = PET_DATA[pet.type];
    const traits = config ? config.personality.join(', ') : 'cute';
    const foods = config ? config.foods.map(f => f.name).join(', ') : 'treats';

    const prompt = `
        You are roleplaying as a virtual pet in a game.
        Your name is ${pet.name}.
        You are a ${pet.type}.
        Your personality traits are: ${traits}.
        You love eating: ${foods}.
        Your owner just said: "${userMessage}".

        Reply to your owner.
        - Keep it short (under 20 words).
        - Be in character.
        - Use cute emojis.
        - If you are a dog, bark/woof. If cat, meow, etc.
    `;

    try {
        const response = await ai.models.generateContent({
            // Use gemini-3-flash-preview for general text and simple Q&A tasks.
            model: 'gemini-3-flash-preview',
            contents: [{ parts: [{ text: prompt }] }],
        });
        // Access .text property directly (not a method).
        return response.text ? response.text.trim() : "...";
    } catch (e) {
        // Silent fail for chat is better than crashing
        return `${pet.name} tilts their head confusedly.`;
    }
};

export const generateWalkEvent = async (pet: Pet, nearbyPeers: RemotePeer[] = []): Promise<any> => {
  // If we have real peers online, we prioritize a social event with them
  const realPeer = nearbyPeers.find(p => p.isWalking);
  const forceSocial = realPeer && Math.random() < 0.6; // 60% chance to meet a real peer if available

  // Hybrid Event Logic (Local Config)
  const config = PET_DATA[pet.type];
  if (!forceSocial && config && config.randomEvents && config.randomEvents.length > 0 && Math.random() < 0.5) {
      const randomIndex = Math.floor(Math.random() * config.randomEvents.length);
      const localEvent = config.randomEvents[randomIndex];
      
      return {
          eventType: localEvent.eventType,
          message: localEvent.message.replace(/{name}/g, pet.name),
          deltaEnergy: localEvent.deltaEnergy,
          deltaHappiness: localEvent.deltaHappiness,
          itemFound: localEvent.itemFound || null,
          otherWalkerName: null,
          conversation: null
      };
  }

  // Fallback to Simple Flavor if no API Key is provided.
  if (!ai) {
    return {
      eventType: 'FLAVOR',
      message: `${pet.name} sniffs a flower enthusiastically. 🌸`,
      deltaEnergy: -2,
      deltaHappiness: 5
    };
  }

  // API Generation
  const preferredFoods = config ? config.foods.map(f => f.id).join(', ') : 'treats';
  const traits = config ? config.personality.join(', ') : 'cute';

  try {
    let prompt = '';

    if (forceSocial && realPeer) {
      const peerConfig = PET_DATA[realPeer.petType];
      const peerTraits = peerConfig ? peerConfig.personality.join(', ') : 'friendly';
      
      prompt = `
        Generate a SOCIAL event for a virtual pet game.
        My pet: ${pet.name} (Type: ${pet.type}, Traits: ${traits}).
        Other walker: ${realPeer.name} (Type: ${realPeer.petType}, Traits: ${peerTraits}).
        
        They just met on the walk!
        Describe the interaction briefly, taking their personalities into account.
        Generate a short greeting that ${realPeer.name} says to ${pet.name}.
        
        Output JSON only.
        eventType MUST be 'SOCIAL'.
        otherWalkerName MUST be '${realPeer.name}'.
      `;
    } else {
      prompt = `
        Generate a random short event for a virtual pet walking game.
        The pet is a ${pet.type} named ${pet.name}.
        Personality Traits: ${traits}.
        Current context: Walking in a peaceful neighborhood or park.
        
        Event Guidelines:
        - 40% chance of FLAVOR (cute behavior based on personality, weather).
        - 30% chance of SOCIAL (meeting a random generated NPC neighbor).
        - 20% chance of ITEM (finding small treasures OR snacks).
        - 10% chance of DANGER (stepped in mud, loud noise, -Happiness).
        
        Important: 
        - If finding an item, prioritize items that a ${pet.type} likes: [${preferredFoods}].
        - Use simple, lowercase IDs for items found if possible (e.g. use 'bone' not 'Old Bone' so it matches inventory).
        - If SOCIAL, make up a funny or cute name for the neighbor and their pet, and a short greeting line.
        Keep descriptions short (under 15 words) and match the pet's personality.
      `;
    }

    const response = await ai.models.generateContent({
      // Use gemini-3-flash-preview for general text and complex event generation.
      model: 'gemini-3-flash-preview',
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: eventSchema,
      },
    });

    // Extract text and parse JSON from the response.
    if (response.text) {
      return JSON.parse(response.text.trim());
    }
    throw new Error("No text in response");
  } catch (error) {
    // Log the specific error for debugging but return a fallback to keep the game alive
    console.warn("Gemini generation skipped (Network/API Error):", error);
    
    // Fallback event so the game loop doesn't break
    return {
      eventType: 'FLAVOR',
      message: `${pet.name} chases a butterfly. 🦋`,
      deltaEnergy: -1,
      deltaHappiness: 2,
      itemFound: null,
      otherWalkerName: null,
      conversation: null
    };
  }
};
