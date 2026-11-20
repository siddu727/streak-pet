// Pure game rules. No React, no storage — easy to test.

export type TaskKind = 'focus' | 'gym' | 'wake' | 'read' | 'water' | 'custom';

export const XP: Record<TaskKind, number> = { focus: 50, gym: 40, wake: 30, read: 25, water: 5, custom: 20 };
export const MILESTONES = [3, 7, 14, 30, 100, 365];
export const REVIVE_COST = 500;
export const XP_PER_LEVEL = 100;

export type Task = { id: string; kind: TaskKind; title: string; streak: number; lastDone: string | null };
export type Pet = { species: string; name: string; level: number; petXp: number; hungryDays: number; dead: boolean };
export type State = {
  day: string; // last processed day, YYYY-MM-DD
  xp: number;
  food: number;
  totalVerified: number;
  fedToday: boolean; // daily-completion food already granted
  tasks: Task[];
  pet: Pet;
  ownedSpecies: string[];
};

export const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const dayDiff = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

export function newGame(species: string, name: string, day = today()): State {
  return {
    day, xp: 0, food: 2, totalVerified: 0, fedToday: false,
    tasks: [
      { id: 'focus', kind: 'focus', title: 'Deep focus 1 hr', streak: 0, lastDone: null },
      { id: 'gym', kind: 'gym', title: 'Hit the gym', streak: 0, lastDone: null },
      { id: 'water', kind: 'water', title: 'Drink water', streak: 0, lastDone: null },
    ],
    pet: { species, name, level: 1, petXp: 0, hungryDays: 0, dead: false },
    ownedSpecies: [species],
  };
}

/** Run the midnight tick for every day passed since state.day. */
export function advanceDays(s: State, now = today()): State {
  const n = dayDiff(s.day, now);
  if (n <= 0) return s;
  const pet = { ...s.pet };
  let food = s.food;
  for (let i = 0; i < n && !pet.dead; i++) {
    if (food > 0) { food--; pet.hungryDays = 0; continue; }
    pet.hungryDays++;
    if (pet.hungryDays >= 2) pet.level--;
    if (pet.level <= 0) { pet.level = 0; pet.dead = true; }
  }
  // Streaks break if a task wasn't done yesterday.
  const yesterday = today(new Date(Date.parse(now) - 86_400_000));
  const tasks = s.tasks.map(t => (t.lastDone === yesterday || t.lastDone === now ? t : { ...t, streak: 0 }));
  return { ...s, day: now, food, pet, tasks, fedToday: false };
}

export type Reward = { xp: number; food: number; milestone: number | null; levelUp: boolean };

export function completeTask(s: State, taskId: string, now = today()): { state: State; reward: Reward } | null {
  const t = s.tasks.find(x => x.id === taskId);
  if (!t || t.lastDone === now || s.pet.dead) return null;
  const streak = t.streak + 1;
  const milestone = MILESTONES.includes(streak) ? streak : null;
  const xp = XP[t.kind] + (milestone ? streak * 5 : 0);
  const tasks = s.tasks.map(x => (x.id === taskId ? { ...x, streak, lastDone: now } : x));
  const totalVerified = s.totalVerified + 1;

  let food = 0;
  if (totalVerified % 15 === 0) food++;
  const allDone = tasks.every(x => x.lastDone === now);
  if (allDone && !s.fedToday) food++;

  const petXp = s.pet.petXp + xp;
  const levels = Math.floor(petXp / XP_PER_LEVEL) - Math.floor(s.pet.petXp / XP_PER_LEVEL);
  const pet = { ...s.pet, petXp, level: s.pet.level + levels };

  return {
    state: { ...s, tasks, totalVerified, xp: s.xp + xp, food: s.food + food, fedToday: s.fedToday || allDone, pet },
    reward: { xp, food, milestone, levelUp: levels > 0 },
  };
}

export function revive(s: State): State | null {
  if (!s.pet.dead || s.xp < REVIVE_COST) return null;
  return { ...s, xp: s.xp - REVIVE_COST, food: Math.max(s.food, 1), pet: { ...s.pet, dead: false, level: 1, hungryDays: 0 } };
}

export type Species = { id: string; name: string; emoji: [string, string, string]; price: number };
export const SPECIES: Species[] = [
  { id: 'blob', name: 'Blob', emoji: ['🥚', '🐣', '🐥'], price: 0 },
  { id: 'cat', name: 'Cat', emoji: ['🥚', '🐱', '🐈'], price: 0 },
  { id: 'pup', name: 'Pup', emoji: ['🥚', '🐶', '🐕'], price: 0 },
  { id: 'axolotl', name: 'Axolotl', emoji: ['🥚', '🦎', '🐉'], price: 800 },
  { id: 'phoenix', name: 'Phoenix', emoji: ['🥚', '🐤', '🦅'], price: 1500 },
  { id: 'dragon', name: 'Dragon', emoji: ['🥚', '🦎', '🐉'], price: 2500 },
];
export const petFace = (p: Pet) => {
  const sp = SPECIES.find(x => x.id === p.species) ?? SPECIES[0];
  if (p.dead) return '🪦';
  return sp.emoji[p.level >= 15 ? 2 : p.level >= 2 ? 1 : 0];
};

export function buySpecies(s: State, id: string): State | null {
  const sp = SPECIES.find(x => x.id === id);
  if (!sp || s.ownedSpecies.includes(id) || s.xp < sp.price) return null;
  return { ...s, xp: s.xp - sp.price, ownedSpecies: [...s.ownedSpecies, id] };
}

export function addTask(s: State, kind: TaskKind, title: string): State {
  return { ...s, tasks: [...s.tasks, { id: `${kind}-${Date.now()}`, kind, title, streak: 0, lastDone: null }] };
}
