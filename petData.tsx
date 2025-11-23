
import React from 'react';
import { PetType, PetConfig } from './types';
import { standardPets } from './config_pets_standard.js';
import { exoticPets } from './config_pets_exotic.js';
import { Dog, Cat, Rabbit, Turtle, Bird, Fish, Rat, Snail, Squirrel } from 'lucide-react';

// 1. Define Icon Map (String Name -> React Component)
const ICON_MAP: Record<string, any> = {
  'Dog': Dog,
  'Cat': Cat,
  'Rabbit': Rabbit,
  'Turtle': Turtle,
  'Bird': Bird,
  'Fish': Fish,
  'Rat': Rat, // Used for Hamster
  'Snail': Snail,
  'Squirrel': Squirrel
};

// 2. Merge Raw Configs
const rawConfigs = {
  ...standardPets,
  ...exoticPets
};

// 3. Hydrate Configs (Inject Icons)
export const PET_DATA: Record<PetType, PetConfig> = {} as Record<PetType, PetConfig>;

Object.values(rawConfigs).forEach((config: any) => {
    const petType = config.id as PetType;
    PET_DATA[petType] = {
        ...config,
        // Map the string 'iconName' to the actual Component, default to Dog if missing
        Icon: ICON_MAP[config.iconName] || Dog 
    };
});
