// Pure game rules. No React, no storage — easy to test.

export type TaskKind = 'focus' | 'gym' | 'wake' | 'read' | 'water' | 'custom';

export const XP: Record<TaskKind, number> = { focus: 50, gym: 40, wake: 30, read: 25, water: 25, custom: 20 };
export const MILESTONES = [3, 7, 14, 30, 100, 365];
export const REVIVE_COST = 500;
export const XP_PER_LEVEL = 100;
export const STARVE_DAYS = 5;
export const DAILY_XP_CAP = 8; // completions per day that pay out; stops add/finish/delete farming
export const MEAL_MIN_TASKS = 3; // the all-done meal needs at least this many tasks done today

export type Task = { id: string; kind: TaskKind; title: string; streak: number; lastDone: string | null; bottleMl?: number; wakeBy?: number }; // wakeBy: minutes after midnight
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
  water?: { day: string; ml: number }; // today's verified drinking
  earned?: { day: string; n: number }; // XP-paying completions today
};

export const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Day strings are calendar dates; do all date maths in UTC so local timezones can't shift them.
const addDays = (d: string, n: number) => new Date(Date.parse(d) + n * 86_400_000).toISOString().slice(0, 10);
const dayDiff = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

export function newGame(species: string, name: string, day = today()): State {
  return {
    day, xp: 0, food: 3, totalVerified: 0, fedToday: false,
    tasks: [
      { id: 'focus', kind: 'focus', title: 'Deep focus 1 hr', streak: 0, lastDone: null },
      { id: 'gym', kind: 'gym', title: 'Hit the gym', streak: 0, lastDone: null },
      { id: 'water', kind: 'water', title: 'Drink 1 litre', streak: 0, lastDone: null },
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
    // Hungry pets shrink, but never below level 1; only STARVE_DAYS in a row kills.
    if (pet.hungryDays >= 2 && pet.level > 1) pet.level--;
    if (pet.hungryDays >= STARVE_DAYS) { pet.level = 0; pet.dead = true; }
  }
  // Streaks break if a task wasn't done yesterday.
  const yesterday = addDays(now, -1);
  const tasks = s.tasks.map(t => (t.lastDone === yesterday || t.lastDone === now ? t : { ...t, streak: 0 }));
  return { ...s, day: now, food, pet, tasks, fedToday: false };
}

export type Reward = { xp: number; food: number; milestone: number | null; levelUp: boolean };

export function completeTask(s: State, taskId: string, now = today()): { state: State; reward: Reward } | null {
  const t = s.tasks.find(x => x.id === taskId);
  // now < s.day means the phone clock went backwards: refuse instead of re-opening old days.
  if (!t || t.lastDone === now || s.pet.dead || now < s.day) return null;
  const n = s.earned?.day === now ? s.earned.n : 0;
  if (n >= DAILY_XP_CAP) return null;
  const streak = t.streak + 1;
  const milestone = MILESTONES.includes(streak) ? streak : null;
  const xp = XP[t.kind] + (milestone ? streak * 5 : 0);
  const tasks = s.tasks.map(x => (x.id === taskId ? { ...x, streak, lastDone: now } : x));
  const totalVerified = s.totalVerified + 1;

  let food = 0;
  if (totalVerified % 15 === 0) food++;
  const allDone = tasks.length >= MEAL_MIN_TASKS && tasks.every(x => x.lastDone === now);
  if (allDone && !s.fedToday) food++;

  const petXp = s.pet.petXp + xp;
  const levels = Math.floor(petXp / XP_PER_LEVEL) - Math.floor(s.pet.petXp / XP_PER_LEVEL);
  const pet = { ...s.pet, petXp, level: s.pet.level + levels };

  return {
    state: { ...s, tasks, totalVerified, xp: s.xp + xp, food: s.food + food, earned: { day: now, n: n + 1 }, fedToday: s.fedToday || allDone, pet },
    reward: { xp, food, milestone, levelUp: levels > 0 },
  };
}

/** Pay XP to revive. Broke players can always revive free, but every streak resets (no softlock). */
export function revive(s: State): State | null {
  if (!s.pet.dead) return null;
  const paid = s.xp >= REVIVE_COST;
  return {
    ...s, xp: paid ? s.xp - REVIVE_COST : s.xp, food: Math.max(s.food, 1),
    tasks: paid ? s.tasks : s.tasks.map(t => ({ ...t, streak: 0 })),
    pet: { ...s.pet, dead: false, level: 1, hungryDays: 0 },
  };
}

export type Species = { id: string; name: string; emoji: [string, string, string]; price: number };
export const SPECIES: Species[] = [
  { id: 'blob', name: 'Blob', emoji: ['🥚', '🐣', '🐥'], price: 0 },
  { id: 'cat', name: 'Cat', emoji: ['🥚', '🐱', '🐈'], price: 0 },
  { id: 'pup', name: 'Pup', emoji: ['🥚', '🐶', '🐕'], price: 0 },
  { id: 'axolotl', name: 'Axolotl', emoji: ['🥚', '🐸', '🦖'], price: 800 },
  { id: 'phoenix', name: 'Phoenix', emoji: ['🥚', '🐤', '🦅'], price: 1500 },
  { id: 'dragon', name: 'Dragon', emoji: ['🥚', '🐲', '🐉'], price: 2500 },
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

// Deleting an unfinished task forfeits today's all-done meal, so you can't delete your way to "all done".
export const removeTask = (s: State, id: string, now = today()): State => ({
  ...s, tasks: s.tasks.filter(t => t.id !== id),
  fedToday: s.fedToday || s.tasks.some(t => t.id === id && t.lastDone !== now),
});
// Wake-up is personal: each wake task has its own "up by" time. Proof counts in the 3 hours before it,
// so night owls can pick 11am, and staying up all night and snapping at 2am doesn't count for a 9am goal.
export const WAKE_WINDOW_MIN = 180;
export const WAKE_TIMES = Array.from({ length: 17 }, (_, i) => 240 + i * 30); // 4:00am .. 12:00pm
export const fmtTime = (m: number) => `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')}${m < 720 ? 'am' : 'pm'}`;
export const wakeOpen = (wakeBy: number, d = new Date()) => {
  const m = d.getHours() * 60 + d.getMinutes();
  return m >= wakeBy - WAKE_WINDOW_MIN && m <= wakeBy;
};
export const BOTTLES = [250, 330, 500, 750, 1000, 1500];
export const FOCUS_MINUTES = 60;

// Timed proof: a START photo, then a FINISH photo at least this many minutes later.
// Water has no wait: drink, then snap. Reading and gym need real time to pass.
export const SESSION_MIN: Partial<Record<TaskKind, number>> = { water: 0, read: 15, gym: 30 };

/** Server-side check of the start photo's measurement. Returns a fail reason or null. */
export function startRule(kind: TaskKind, metric: number | null): string | null {
  if (kind === 'water' && !(metric != null && metric >= 25)) return 'Fill it up first: start with the bottle at least a quarter full.';
  if (kind === 'read' && metric == null) return 'Make the page number visible in the photo.';
  return null;
}

/** Compares start vs finish measurements. Returns a fail reason or null. */
export function finishRule(kind: TaskKind, start: number | null, end: number | null): string | null {
  if (kind === 'water' && !(start != null && end != null && start - end >= 10))
    return `Water went from ~${start ?? '?'}% to ~${end ?? '?'}%. Actually drink it.`;
  if (kind === 'read' && !(start != null && end != null && end - start >= 5))
    return `Page ${start ?? '?'} to ${end ?? '?'}. Read at least 5 pages.`;
  return null;
}

export const WATER_GOAL_ML = 1000;
export const waterToday = (s: State, now = today()) => (s.water?.day === now ? s.water.ml : 0);

/** Log verified ml. The water task completes (XP, streak) once today's total reaches the goal. */
export function addWater(s: State, taskId: string, ml: number, now = today()) {
  const total = waterToday(s, now) + Math.max(0, Math.round(ml));
  const next = { ...s, water: { day: now, ml: total } };
  const done = total >= WATER_GOAL_ML ? completeTask(next, taskId, now) : null;
  return { state: done?.state ?? next, reward: done?.reward ?? null, total };
}

// Why each habit matters, and honest words when a check fails. Shown around proof photos.
export const WHY: Record<TaskKind, string[]> = {
  focus: ['One deep hour beats a whole distracted day.', 'Future you is built in hours like this one.', 'Attention is the rarest thing you own. You just spent it on yourself.'],
  gym: ['Strong body, calmer mind.', 'Every rep is a promise kept to yourself.', 'You showed up. That is most of it.'],
  wake: ['Owning your morning is owning your day.', 'You beat the snooze button. That is real discipline.', 'Early quiet hours are yours alone.'],
  read: ['Ten pages a day is a dozen books a year.', 'Every page is a conversation with someone smarter.', 'Reading is how you borrow a lifetime of lessons.'],
  water: ['Your brain is mostly water. Keep it sharp.', 'Small sips, big energy.', 'Taking care of yourself starts with the basics.'],
  custom: ['Small steps, every day, add up to a different life.', 'You said you would, and you did.', 'This is what growth looks like up close.'],
};
export const HONEST = [
  'Nobody else is checking. This is only ever between you and you.',
  'Faking a photo fools the app, not your future.',
  'The pet is just a mirror. The real streak is the person you are becoming.',
  'A missed day is data, not a verdict. Come back tomorrow.',
];
export const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
