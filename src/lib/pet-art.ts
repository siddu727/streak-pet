// Generated list of pet art (scripts/pets). Metro needs static requires.
import { Pet, petArtKey } from './game';

export const PET_ART: Record<string, number> = {
  'axolotl-adult-happy': require('../../assets/pets/axolotl-adult-happy.png'),
  'axolotl-adult-sad': require('../../assets/pets/axolotl-adult-sad.png'),
  'axolotl-baby-happy': require('../../assets/pets/axolotl-baby-happy.png'),
  'axolotl-baby-sad': require('../../assets/pets/axolotl-baby-sad.png'),
  'axolotl-egg': require('../../assets/pets/axolotl-egg.png'),
  'blob-adult-happy': require('../../assets/pets/blob-adult-happy.png'),
  'blob-adult-sad': require('../../assets/pets/blob-adult-sad.png'),
  'blob-baby-happy': require('../../assets/pets/blob-baby-happy.png'),
  'blob-baby-sad': require('../../assets/pets/blob-baby-sad.png'),
  'blob-egg': require('../../assets/pets/blob-egg.png'),
  'cat-adult-happy': require('../../assets/pets/cat-adult-happy.png'),
  'cat-adult-sad': require('../../assets/pets/cat-adult-sad.png'),
  'cat-baby-happy': require('../../assets/pets/cat-baby-happy.png'),
  'cat-baby-sad': require('../../assets/pets/cat-baby-sad.png'),
  'cat-egg': require('../../assets/pets/cat-egg.png'),
  'dragon-adult-happy': require('../../assets/pets/dragon-adult-happy.png'),
  'dragon-adult-sad': require('../../assets/pets/dragon-adult-sad.png'),
  'dragon-baby-happy': require('../../assets/pets/dragon-baby-happy.png'),
  'dragon-baby-sad': require('../../assets/pets/dragon-baby-sad.png'),
  'dragon-egg': require('../../assets/pets/dragon-egg.png'),
  'grave': require('../../assets/pets/grave.png'),
  'phoenix-adult-happy': require('../../assets/pets/phoenix-adult-happy.png'),
  'phoenix-adult-sad': require('../../assets/pets/phoenix-adult-sad.png'),
  'phoenix-baby-happy': require('../../assets/pets/phoenix-baby-happy.png'),
  'phoenix-baby-sad': require('../../assets/pets/phoenix-baby-sad.png'),
  'phoenix-egg': require('../../assets/pets/phoenix-egg.png'),
  'pup-adult-happy': require('../../assets/pets/pup-adult-happy.png'),
  'pup-adult-sad': require('../../assets/pets/pup-adult-sad.png'),
  'pup-baby-happy': require('../../assets/pets/pup-baby-happy.png'),
  'pup-baby-sad': require('../../assets/pets/pup-baby-sad.png'),
  'pup-egg': require('../../assets/pets/pup-egg.png'),
};

export const petArt = (p: Pet, food = 1) => PET_ART[petArtKey(p, food)] ?? PET_ART.grave;
