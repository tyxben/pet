
import React from 'react';
import { PetType, PetConfig } from './types';
import { Dog, Cat, Rabbit, Turtle, Bird, Fish, Rat, Snail, Squirrel } from 'lucide-react';

export const PET_DATA: Record<PetType, PetConfig> = {
  [PetType.DOG]: {
    id: PetType.DOG,
    label: 'Dog',
    description: 'A loyal and energetic companion who loves long walks.',
    personality: ['loyal', 'energetic', 'friendly', 'food-motivated'],
    Icon: Dog,
    colorClass: 'text-amber-700',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
    foods: [
      { id: 'bone', name: 'Old Bone', cost: 0, energy: 10, happiness: 5, icon: '🦴' },
      { id: 'steak', name: 'Juicy Steak', cost: 50, energy: 50, happiness: 25, icon: '🥩' },
    ]
  },
  [PetType.CAT]: {
    id: PetType.CAT,
    label: 'Cat',
    description: 'Independent and mysterious. Walks on their own terms.',
    personality: ['aloof', 'curious', 'graceful', 'finicky'],
    Icon: Cat,
    colorClass: 'text-slate-600',
    bgClass: 'bg-slate-50',
    borderClass: 'border-slate-200',
    foods: [
      { id: 'milk', name: 'Warm Milk', cost: 0, energy: 10, happiness: 5, icon: '🥛' },
      { id: 'tuna', name: 'Premium Tuna', cost: 50, energy: 40, happiness: 30, icon: '🐟' },
    ]
  },
  [PetType.RABBIT]: {
    id: PetType.RABBIT,
    label: 'Bunny',
    description: 'Fast and jittery. Loves hopping around in the grass.',
    personality: ['skittish', 'fast', 'gentle', 'alert'],
    Icon: Rabbit,
    colorClass: 'text-pink-400',
    bgClass: 'bg-pink-50',
    borderClass: 'border-pink-200',
    foods: [
      { id: 'lettuce', name: 'Lettuce Leaf', cost: 0, energy: 10, happiness: 5, icon: '🥬' },
      { id: 'carrot', name: 'Crunchy Carrot', cost: 40, energy: 45, happiness: 20, icon: '🥕' },
    ]
  },
  [PetType.TURTLE]: {
    id: PetType.TURTLE,
    label: 'Turtle',
    description: 'Takes life slow. Very wise and surprisingly determined.',
    personality: ['slow', 'wise', 'steady', 'relaxed'],
    Icon: Turtle,
    colorClass: 'text-emerald-600',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
    foods: [
      { id: 'cucumber', name: 'Cucumber Slice', cost: 0, energy: 8, happiness: 5, icon: '🥒' },
      { id: 'shrimp', name: 'Dried Shrimp', cost: 45, energy: 40, happiness: 20, icon: '🦐' },
    ]
  },
  [PetType.BIRD]: {
    id: PetType.BIRD,
    label: 'Bird',
    description: 'Chirpy and musical. Loves to sing to neighbors.',
    personality: ['musical', 'chatty', 'cheerful', 'flighty'],
    Icon: Bird,
    colorClass: 'text-sky-500',
    bgClass: 'bg-sky-50',
    borderClass: 'border-sky-200',
    foods: [
      { id: 'seeds', name: 'Bird Seeds', cost: 0, energy: 10, happiness: 5, icon: '🌰' },
      { id: 'worm', name: 'Mealworm Treat', cost: 30, energy: 35, happiness: 25, icon: '🐛' },
    ]
  },
  [PetType.FISH]: {
    id: PetType.FISH,
    label: 'Fish',
    description: 'A magical floating fish. Don\'t ask how it walks.',
    personality: ['silent', 'glub-glub', 'philosophical', 'wet'],
    Icon: Fish,
    colorClass: 'text-orange-500',
    bgClass: 'bg-orange-50',
    borderClass: 'border-orange-200',
    foods: [
      { id: 'flakes', name: 'Fish Flakes', cost: 0, energy: 8, happiness: 3, icon: '🧂' },
      { id: 'bloodworm', name: 'Bloodworms', cost: 35, energy: 30, happiness: 20, icon: '🪱' },
    ]
  },
  [PetType.HAMSTER]: {
    id: PetType.HAMSTER,
    label: 'Hamster',
    description: 'Tiny ball of energy. Runs everywhere.',
    personality: ['hyperactive', 'tiny', 'greedy', 'cute'],
    Icon: Rat,
    colorClass: 'text-amber-300',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
    foods: [
      { id: 'sunflower', name: 'Sunflower Seeds', cost: 0, energy: 10, happiness: 5, icon: '🌻' },
      { id: 'cheese', name: 'Cheese Cube', cost: 35, energy: 40, happiness: 25, icon: '🧀' },
    ]
  },
  [PetType.SNAIL]: {
    id: PetType.SNAIL,
    label: 'Snail',
    description: 'The slowest walker. Enjoys damp days and leaves.',
    personality: ['patient', 'slimy', 'introverted', 'nature-lover'],
    Icon: Snail,
    colorClass: 'text-rose-400',
    bgClass: 'bg-rose-50',
    borderClass: 'border-rose-200',
    foods: [
      { id: 'leaf', name: 'Green Leaf', cost: 0, energy: 5, happiness: 3, icon: '🍃' },
      { id: 'mushroom', name: 'Tiny Mushroom', cost: 30, energy: 30, happiness: 15, icon: '🍄' },
    ]
  },
  [PetType.SQUIRREL]: {
    id: PetType.SQUIRREL,
    label: 'Squirrel',
    description: 'Always looking for nuts. Suspicious of everyone.',
    personality: ['paranoid', 'twitchy', 'acrobatic', 'hoarder'],
    Icon: Squirrel,
    colorClass: 'text-orange-800',
    bgClass: 'bg-orange-50',
    borderClass: 'border-orange-200',
    foods: [
      { id: 'acorn', name: 'Acorn', cost: 0, energy: 12, happiness: 5, icon: '🌰' },
      { id: 'walnut', name: 'Walnut', cost: 40, energy: 45, happiness: 20, icon: '🥜' },
    ]
  }
};
