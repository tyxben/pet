
export const standardPets = {
  DOG: {
    id: 'DOG',
    label: 'Dog',
    description: 'A loyal and energetic companion who loves long walks.',
    personality: ['loyal', 'energetic', 'friendly', 'food-motivated'],
    iconName: 'Dog',
    colorClass: 'text-amber-700',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
    foods: [
      { id: 'bone', name: 'Old Bone', cost: 0, energy: 10, happiness: 5, icon: '🦴' },
      { id: 'steak', name: 'Juicy Steak', cost: 50, energy: 50, happiness: 25, icon: '🥩' },
    ],
    randomEvents: [
      { message: '{name} chases their own tail in circles!', eventType: 'FLAVOR', deltaEnergy: -5, deltaHappiness: 10 },
      { message: '{name} found a stick! It is a good stick.', eventType: 'ITEM', deltaEnergy: -2, deltaHappiness: 5, itemFound: 'stick' },
      { message: '{name} barks at a squirrel climbing a tree.', eventType: 'FLAVOR', deltaEnergy: -3, deltaHappiness: 2 },
      { message: '{name} rolls in a patch of fresh grass.', eventType: 'FLAVOR', deltaEnergy: -2, deltaHappiness: 8 },
      { message: '{name} stopped to sniff a fire hydrant.', eventType: 'FLAVOR', deltaEnergy: -1, deltaHappiness: 2 },
      { message: '{name} dug a hole and found nothing.', eventType: 'FLAVOR', deltaEnergy: -5, deltaHappiness: 1 },
      { message: '{name} got the zoomies and ran in a figure-8!', eventType: 'FLAVOR', deltaEnergy: -10, deltaHappiness: 15 },
      { message: '{name} sneezed and scared themselves.', eventType: 'FLAVOR', deltaEnergy: 0, deltaHappiness: 2 },
      { message: '{name} gives you the puppy eyes.', eventType: 'FLAVOR', deltaEnergy: 0, deltaHappiness: 5 },
      { message: '{name} found a tennis ball!', eventType: 'ITEM', deltaEnergy: -2, deltaHappiness: 10, itemFound: 'ball' }
    ]
  },
  CAT: {
    id: 'CAT',
    label: 'Cat',
    description: 'Independent and mysterious. Walks on their own terms.',
    personality: ['aloof', 'curious', 'graceful', 'finicky'],
    iconName: 'Cat',
    colorClass: 'text-slate-600',
    bgClass: 'bg-slate-50',
    borderClass: 'border-slate-200',
    foods: [
      { id: 'milk', name: 'Warm Milk', cost: 0, energy: 10, happiness: 5, icon: '🥛' },
      { id: 'tuna', name: 'Premium Tuna', cost: 50, energy: 40, happiness: 30, icon: '🐟' },
    ],
    randomEvents: [
      { message: '{name} pushes a pebble off the sidewalk.', eventType: 'FLAVOR', deltaEnergy: -2, deltaHappiness: 5 },
      { message: '{name} judges a passing pigeon silently.', eventType: 'FLAVOR', deltaEnergy: 0, deltaHappiness: 2 },
      { message: '{name} found a shiny bottle cap!', eventType: 'ITEM', deltaEnergy: -1, deltaHappiness: 5, itemFound: 'bottle_cap' },
      { message: '{name} refuses to walk and demands to be carried.', eventType: 'DANGER', deltaEnergy: -5, deltaHappiness: -5 },
      { message: '{name} stretches elegantly in a sunbeam.', eventType: 'FLAVOR', deltaEnergy: 5, deltaHappiness: 5 },
      { message: '{name} chattered at a bug on a wall.', eventType: 'FLAVOR', deltaEnergy: -1, deltaHappiness: 3 },
      { message: '{name} aggressively rubbed against a lamp post.', eventType: 'FLAVOR', deltaEnergy: -2, deltaHappiness: 5 },
      { message: '{name} sat down and groomed for 5 minutes.', eventType: 'FLAVOR', deltaEnergy: 5, deltaHappiness: 2 },
      { message: '{name} arched back at a passing dog.', eventType: 'DANGER', deltaEnergy: -5, deltaHappiness: -2 },
      { message: '{name} found a lost feather toy!', eventType: 'ITEM', deltaEnergy: -2, deltaHappiness: 8, itemFound: 'feather' }
    ]
  },
  RABBIT: {
    id: 'RABBIT',
    label: 'Bunny',
    description: 'Fast and jittery. Loves hopping around in the grass.',
    personality: ['skittish', 'fast', 'gentle', 'alert'],
    iconName: 'Rabbit',
    colorClass: 'text-pink-400',
    bgClass: 'bg-pink-50',
    borderClass: 'border-pink-200',
    foods: [
      { id: 'lettuce', name: 'Lettuce Leaf', cost: 0, energy: 10, happiness: 5, icon: '🥬' },
      { id: 'carrot', name: 'Crunchy Carrot', cost: 40, energy: 45, happiness: 20, icon: '🥕' },
    ],
    randomEvents: [
      { message: '{name} performs a happy binky hop!', eventType: 'FLAVOR', deltaEnergy: -5, deltaHappiness: 15 },
      { message: '{name} wiggles their nose at a dandelion.', eventType: 'FLAVOR', deltaEnergy: -1, deltaHappiness: 3 },
      { message: '{name} found a clover patch!', eventType: 'ITEM', deltaEnergy: 5, deltaHappiness: 5, itemFound: 'clover' },
      { message: '{name} froze because a leaf moved.', eventType: 'DANGER', deltaEnergy: -2, deltaHappiness: -2 },
      { message: '{name} cleans their long ears.', eventType: 'FLAVOR', deltaEnergy: 0, deltaHappiness: 2 },
      { message: '{name} thumped the ground warningly.', eventType: 'FLAVOR', deltaEnergy: -2, deltaHappiness: 0 },
      { message: '{name} ate a flower when you weren\'t looking.', eventType: 'FLAVOR', deltaEnergy: 5, deltaHappiness: 5 },
      { message: '{name} zoomed through a bush.', eventType: 'FLAVOR', deltaEnergy: -5, deltaHappiness: 5 },
      { message: '{name} found a dandelion root!', eventType: 'ITEM', deltaEnergy: 5, deltaHappiness: 5, itemFound: 'root' }
    ]
  },
  BIRD: {
    id: 'BIRD',
    label: 'Bird',
    description: 'Chirpy and musical. Loves to sing to neighbors.',
    personality: ['musical', 'chatty', 'cheerful', 'flighty'],
    iconName: 'Bird',
    colorClass: 'text-sky-500',
    bgClass: 'bg-sky-50',
    borderClass: 'border-sky-200',
    foods: [
      { id: 'seeds', name: 'Bird Seeds', cost: 0, energy: 10, happiness: 5, icon: '🌰' },
      { id: 'worm', name: 'Mealworm Treat', cost: 30, energy: 35, happiness: 25, icon: '🐛' },
    ],
    randomEvents: [
      { message: '{name} sings a beautiful melody.', eventType: 'FLAVOR', deltaEnergy: -3, deltaHappiness: 8 },
      { message: '{name} found a shiny wrapper!', eventType: 'ITEM', deltaEnergy: -1, deltaHappiness: 5, itemFound: 'shiny_thing' },
      { message: '{name} flutters wings excitedly.', eventType: 'FLAVOR', deltaEnergy: -2, deltaHappiness: 2 },
      { message: '{name} pooped on a park bench. Oops.', eventType: 'FLAVOR', deltaEnergy: -1, deltaHappiness: 5 },
      { message: '{name} mimicked a car alarm.', eventType: 'FLAVOR', deltaEnergy: -2, deltaHappiness: 5 },
      { message: '{name} preens feathers meticulously.', eventType: 'FLAVOR', deltaEnergy: 2, deltaHappiness: 3 },
      { message: '{name} pecked at a shoelace.', eventType: 'FLAVOR', deltaEnergy: -1, deltaHappiness: 2 },
      { message: '{name} puffed up into a ball.', eventType: 'FLAVOR', deltaEnergy: 1, deltaHappiness: 2 },
      { message: '{name} found a loose button!', eventType: 'ITEM', deltaEnergy: 0, deltaHappiness: 5, itemFound: 'button' }
    ]
  }
};
