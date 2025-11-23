
export const exoticPets = {
  TURTLE: {
    id: 'TURTLE',
    label: 'Turtle',
    description: 'Takes life slow. Very wise and surprisingly determined.',
    personality: ['slow', 'wise', 'steady', 'relaxed'],
    iconName: 'Turtle',
    colorClass: 'text-emerald-600',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
    foods: [
      { id: 'cucumber', name: 'Cucumber Slice', cost: 0, energy: 8, happiness: 5, icon: '🥒' },
      { id: 'shrimp', name: 'Dried Shrimp', cost: 45, energy: 40, happiness: 20, icon: '🦐' },
    ],
    randomEvents: [
      { message: '{name} takes a single step. Good job.', eventType: 'FLAVOR', deltaEnergy: -1, deltaHappiness: 2 },
      { message: '{name} contemplates the universe inside the shell.', eventType: 'FLAVOR', deltaEnergy: 2, deltaHappiness: 5 },
      { message: '{name} snapped at a passing fly.', eventType: 'FLAVOR', deltaEnergy: -2, deltaHappiness: 1 },
      { message: '{name} found a nice smooth rock.', eventType: 'ITEM', deltaEnergy: -1, deltaHappiness: 3, itemFound: 'rock' },
      { message: '{name} ignored the laws of physics and moved fast.', eventType: 'FLAVOR', deltaEnergy: -10, deltaHappiness: 10 },
      { message: '{name} blinked slowly at a butterfly.', eventType: 'FLAVOR', deltaEnergy: 0, deltaHappiness: 3 },
      { message: '{name} hissed at a shoe.', eventType: 'FLAVOR', deltaEnergy: -2, deltaHappiness: 0 },
      { message: '{name} is sunbathing on the sidewalk.', eventType: 'FLAVOR', deltaEnergy: 5, deltaHappiness: 5 },
      { message: '{name} found a piece of lettuce!', eventType: 'ITEM', deltaEnergy: 5, deltaHappiness: 5, itemFound: 'lettuce' }
    ]
  },
  FISH: {
    id: 'FISH',
    label: 'Fish',
    description: 'A magical floating fish. Don\'t ask how it walks.',
    personality: ['silent', 'glub-glub', 'philosophical', 'wet'],
    iconName: 'Fish',
    colorClass: 'text-orange-500',
    bgClass: 'bg-orange-50',
    borderClass: 'border-orange-200',
    foods: [
      { id: 'flakes', name: 'Fish Flakes', cost: 0, energy: 8, happiness: 3, icon: '🧂' },
      { id: 'bloodworm', name: 'Bloodworms', cost: 35, energy: 30, happiness: 20, icon: '🪱' },
    ],
    randomEvents: [
      { message: '{name} blows a large bubble.', eventType: 'FLAVOR', deltaEnergy: -1, deltaHappiness: 2 },
      { message: '{name} swims through the air gracefully.', eventType: 'FLAVOR', deltaEnergy: -2, deltaHappiness: 2 },
      { message: '{name} stares blankly into the void.', eventType: 'FLAVOR', deltaEnergy: 1, deltaHappiness: 1 },
      { message: '{name} almost dried out! Needs water!', eventType: 'DANGER', deltaEnergy: -10, deltaHappiness: -5 },
      { message: '{name} did a flip!', eventType: 'FLAVOR', deltaEnergy: -3, deltaHappiness: 5 },
      { message: '{name} found a plastic diver!', eventType: 'ITEM', deltaEnergy: 0, deltaHappiness: 5, itemFound: 'diver' },
      { message: '{name} gurgled a song.', eventType: 'FLAVOR', deltaEnergy: -1, deltaHappiness: 2 },
      { message: '{name} puffed gills at a stranger.', eventType: 'FLAVOR', deltaEnergy: -1, deltaHappiness: 1 }
    ]
  },
  HAMSTER: {
    id: 'HAMSTER',
    label: 'Hamster',
    description: 'Tiny ball of energy. Runs everywhere.',
    personality: ['hyperactive', 'tiny', 'greedy', 'cute'],
    iconName: 'Rat', // Maps to Lucide 'Rat' icon
    colorClass: 'text-amber-300',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
    foods: [
      { id: 'sunflower', name: 'Sunflower Seeds', cost: 0, energy: 10, happiness: 5, icon: '🌻' },
      { id: 'cheese', name: 'Cheese Cube', cost: 35, energy: 40, happiness: 25, icon: '🧀' },
    ],
    randomEvents: [
      { message: '{name} stuffed cheeks with invisible food.', eventType: 'FLAVOR', deltaEnergy: -2, deltaHappiness: 5 },
      { message: '{name} runs in circles incredibly fast!', eventType: 'FLAVOR', deltaEnergy: -10, deltaHappiness: 10 },
      { message: '{name} found a loose button!', eventType: 'ITEM', deltaEnergy: -1, deltaHappiness: 5, itemFound: 'button' },
      { message: '{name} fell asleep instantly.', eventType: 'FLAVOR', deltaEnergy: 10, deltaHappiness: 2 },
      { message: '{name} tries to climb your leg.', eventType: 'FLAVOR', deltaEnergy: -5, deltaHappiness: 5 },
      { message: '{name} squeaked at a crumb.', eventType: 'FLAVOR', deltaEnergy: -1, deltaHappiness: 1 },
      { message: '{name} vanished for 2 seconds then reappeared.', eventType: 'FLAVOR', deltaEnergy: -2, deltaHappiness: 0 },
      { message: '{name} found a cardboard tube!', eventType: 'ITEM', deltaEnergy: -2, deltaHappiness: 10, itemFound: 'tube' }
    ]
  },
  SNAIL: {
    id: 'SNAIL',
    label: 'Snail',
    description: 'The slowest walker. Enjoys damp days and leaves.',
    personality: ['patient', 'slimy', 'introverted', 'nature-lover'],
    iconName: 'Snail',
    colorClass: 'text-rose-400',
    bgClass: 'bg-rose-50',
    borderClass: 'border-rose-200',
    foods: [
      { id: 'leaf', name: 'Green Leaf', cost: 0, energy: 5, happiness: 3, icon: '🍃' },
      { id: 'mushroom', name: 'Tiny Mushroom', cost: 30, energy: 30, happiness: 15, icon: '🍄' },
    ],
    randomEvents: [
      { message: '{name} left a slime trail on the pavement.', eventType: 'FLAVOR', deltaEnergy: -2, deltaHappiness: 1 },
      { message: '{name} retreated into shell for a nap.', eventType: 'FLAVOR', deltaEnergy: 5, deltaHappiness: 2 },
      { message: '{name} found a dew drop!', eventType: 'FLAVOR', deltaEnergy: 2, deltaHappiness: 5 },
      { message: '{name} is moving at top speed (1cm/min).', eventType: 'FLAVOR', deltaEnergy: -5, deltaHappiness: 1 },
      { message: '{name} stuck to a leaf.', eventType: 'FLAVOR', deltaEnergy: -1, deltaHappiness: 2 },
      { message: '{name} waved eyestalks around.', eventType: 'FLAVOR', deltaEnergy: -1, deltaHappiness: 2 },
      { message: '{name} found a strawberry top!', eventType: 'ITEM', deltaEnergy: 5, deltaHappiness: 10, itemFound: 'berry_top' },
      { message: '{name} avoided a salt crystal. Phew.', eventType: 'DANGER', deltaEnergy: -5, deltaHappiness: -5 }
    ]
  },
  SQUIRREL: {
    id: 'SQUIRREL',
    label: 'Squirrel',
    description: 'Always looking for nuts. Suspicious of everyone.',
    personality: ['paranoid', 'twitchy', 'acrobatic', 'hoarder'],
    iconName: 'Squirrel',
    colorClass: 'text-orange-800',
    bgClass: 'bg-orange-50',
    borderClass: 'border-orange-200',
    foods: [
      { id: 'acorn', name: 'Acorn', cost: 0, energy: 12, happiness: 5, icon: '🌰' },
      { id: 'walnut', name: 'Walnut', cost: 40, energy: 45, happiness: 20, icon: '🥜' },
    ],
    randomEvents: [
      { message: '{name} twitched tail nervously.', eventType: 'FLAVOR', deltaEnergy: -1, deltaHappiness: 0 },
      { message: '{name} climbed a lamppost instantly.', eventType: 'FLAVOR', deltaEnergy: -5, deltaHappiness: 5 },
      { message: '{name} buried a phantom nut.', eventType: 'FLAVOR', deltaEnergy: -2, deltaHappiness: 2 },
      { message: '{name} found a lost peanut!', eventType: 'ITEM', deltaEnergy: 5, deltaHappiness: 5, itemFound: 'peanut' },
      { message: '{name} yelled at a crow.', eventType: 'FLAVOR', deltaEnergy: -3, deltaHappiness: 3 },
      { message: '{name} forgot where the stash is.', eventType: 'DANGER', deltaEnergy: -5, deltaHappiness: -5 },
      { message: '{name} sat up on hind legs.', eventType: 'FLAVOR', deltaEnergy: 0, deltaHappiness: 1 },
      { message: '{name} found a bird feeder to raid!', eventType: 'ITEM', deltaEnergy: 10, deltaHappiness: 10, itemFound: 'seeds' }
    ]
  }
};
