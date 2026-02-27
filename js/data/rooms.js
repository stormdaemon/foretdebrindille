// Room definitions for La Cabane de Brindille
// New layout with exterior entrance and reorganized connections

export const ROOMS = [
  {
    id: 'exterior',
    name: 'Foret',
    x: 0, z: 11.5,
    width: 20, depth: 16, height: 12,
    isExterior: true,
    doors: [
      { wall: 'north', to: 'salon', at: 0.5 }
    ],
    props: []
  },
  {
    id: 'salon',
    name: 'Salon',
    x: 0, z: 0,
    width: 7, depth: 7, height: 3,
    doors: [
      { wall: 'south', to: 'exterior', at: 0.5 },
      { wall: 'west', to: 'cuisine', at: 0.5 },
      { wall: 'north', to: 'chambre', at: 0.5 },
      { wall: 'east', to: 'couloir', at: 0.5 }
    ],
    props: []
  },
  {
    id: 'cuisine',
    name: 'Cuisine',
    x: -6, z: 0,
    width: 5, depth: 5.5, height: 3,
    doors: [
      { wall: 'east', to: 'salon', at: 0.5 },
      { wall: 'west', to: 'serre', at: 0.5 },
      { wall: 'south', to: 'sous_sol', at: 0.5 }
    ],
    props: []
  },
  {
    id: 'chambre',
    name: 'Chambre',
    x: 0, z: -6,
    width: 5, depth: 5, height: 3,
    doors: [
      { wall: 'south', to: 'salon', at: 0.5 },
      { wall: 'north', to: 'grenier', at: 0.5 }
    ],
    props: []
  },
  {
    id: 'couloir',
    name: 'Couloir',
    x: 11, z: 0,
    width: 15, depth: 2.5, height: 3,
    isImpossible: true,
    doors: [
      { wall: 'west', to: 'salon', at: 0.5 },
      { wall: 'east', to: 'sdb', at: 0.5 }
    ],
    props: []
  },
  {
    id: 'sdb',
    name: 'Salle de bain',
    x: 20.5, z: 0,
    width: 4, depth: 4, height: 3,
    doors: [
      { wall: 'west', to: 'couloir', at: 0.5 }
    ],
    props: []
  },
  {
    id: 'sous_sol',
    name: 'Sous-sol',
    x: -6, z: 5.75,
    width: 6, depth: 6, height: 3,
    floorType: 'stone',
    wallType: 'stone',
    doors: [
      { wall: 'north', to: 'cuisine', at: 0.5 },
      { wall: 'east', to: 'piece_cachee', at: 0.5 }
    ],
    props: []
  },
  {
    id: 'grenier',
    name: 'Grenier',
    x: 0, z: -11,
    width: 5, depth: 5, height: 2.5,
    doors: [
      { wall: 'south', to: 'chambre', at: 0.5 }
    ],
    props: []
  },
  {
    id: 'serre',
    name: 'Serre',
    x: -11, z: 0,
    width: 5, depth: 5, height: 3,
    isOvergrown: true,
    doors: [
      { wall: 'east', to: 'cuisine', at: 0.5 }
    ],
    props: []
  },
  {
    id: 'piece_cachee',
    name: 'Piece cachee',
    x: -1, z: 5.75,
    width: 4, depth: 4, height: 3,
    floorType: 'stone',
    wallType: 'stone',
    doors: [
      { wall: 'west', to: 'sous_sol', at: 0.5 }
    ],
    props: []
  }
];

// Notes required to open each door connection (sorted key)
// 0 = starts already open, >0 = locked until that many notes are found
// Progression: salon(1) → cuisine(2) → chambre(3) → couloir(4)
//   → sdb(5) → serre(6) → sous_sol(7) → piece_cachee(8)
export const DOOR_REQUIREMENTS = {
  'exterior_salon': 0,
  'cuisine_salon': 0,
  'chambre_salon': 2,
  'couloir_salon': 3,
  'couloir_sdb': 4,
  'cuisine_serre': 5,
  'chambre_grenier': 6,
  'cuisine_sous_sol': 6,
  'piece_cachee_sous_sol': 7
};
