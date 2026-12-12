// What the pet says in notifications over the next week. Pure, so it can be tested without a phone.
// It assumes you do nothing from now on; opening the app reschedules with the real state.
import { STARVE_DAYS, today } from './game.ts';
import type { State } from './game.ts';

export type Nudge = { at: Date; title: string; body: string; sad: boolean };

const pickBy = <T,>(xs: T[], seed: number) => xs[Math.abs(seed) % xs.length];

export function planNudges(s: State, now = new Date()): Nudge[] {
  const name = s.pet.name;
  const d0 = today(now);
  const left = s.tasks.filter(t => t.lastDone !== d0).length;
  const streak = Math.max(0, ...s.tasks.map(t => t.streak));
  const out: Nudge[] = [];
  const at = (day: number, h: number, m = 0) => { const x = new Date(now); x.setDate(x.getDate() + day); x.setHours(h, m, 0, 0); return x; };
  const push = (n: Nudge) => { if (n.at.getTime() > now.getTime()) out.push(n); };
  if (s.pet.dead) {
    push({ at: at(1, 19), title: `${name} is gone 🪦`, body: 'Come back and bring them back to life. They would want that.', sad: true });
    return out;
  }

  for (let day = 0; day < 7; day++) {
    if (day === 0 && left === 0) continue; // all done today: leave them alone
    // Food is eaten at midnight, so with F meals the pet first goes hungry on day F+1.
    const hungry = Math.max(0, day - s.food + (s.pet.hungryDays > 0 ? s.pet.hungryDays : 0));
    const todo = day === 0 ? left : s.tasks.length;
    const seed = day * 7 + streak;

    if (hungry >= STARVE_DAYS - 1) {
      push({ at: at(day, 12), title: `${name} won't make it past tonight 😭`, body: `${STARVE_DAYS - 1} days without food. One task feeds them. Please.`, sad: true });
      push({ at: at(day, 20), title: `Last chance for ${name}`, body: 'Do any task in the next few hours or they die at midnight.', sad: true });
      continue;
    }
    if (hungry > 0) {
      push({ at: at(day, 13), title: pickBy([`${name} is starving 🥺`, `${name}'s tummy is rumbling`, `${name} hasn't eaten in ${hungry} day${hungry > 1 ? 's' : ''}`], seed),
        body: pickBy(['They keep staring at the door, waiting for you.', 'They are getting smaller. Feed them one task.', 'Remember them? They remember you.'], seed), sad: true });
      continue;
    }

    push({ at: at(day, 13), title: pickBy([`${name} misses you 👀`, `${name} is bored`, `Hey, it's ${name}`], seed),
      body: pickBy([`${todo} task${todo > 1 ? 's' : ''} to go today. I believe in you (mostly).`, 'Quick one now, and I will do a little dance.', 'Water first? Easy XP. Just saying.'], seed), sad: false });
    push({ at: at(day, 20), title: pickBy([`${name} is hungry 🍗`, `Dinner time for ${name}?`, `${name} is looking at you like this 🥺`], seed),
      body: day === 0 ? `${todo} task${todo > 1 ? 's' : ''} left. Finish them all for a meal.` : 'Finish your tasks to feed them before midnight.', sad: true });
    // Any later day means today was skipped (doing a task opens the app, which reschedules), so the streak is already gone.
    if (streak > 0 && day === 0) push({ at: at(0, 22, 30), title: `🔥 Your ${streak}-day streak ends at midnight`, body: pickBy([`${name} is crying. Don't let it reset to 0.`, `${streak} days of work. ${name} is begging you.`, `90 minutes left. ${name} can't watch.`], seed), sad: true });
    if (streak > 1 && day === 1) push({ at: at(1, 9), title: `${name} is sad your ${streak}-day streak broke 💔`, body: 'Start a new one today. Day 1 is the hardest.', sad: true });
  }
  return out;
}
