import assert from 'node:assert';
import { newGame, completeTask } from './game.ts';
import { planNudges } from './nudges.ts';

const morning = new Date(2026, 0, 10, 8, 0);
let s = newGame('cat', 'Mochi', '2026-01-10');
let n = planNudges(s, morning);
assert.ok(n.length > 0 && n.every(x => x.at > morning), 'only future nudges');
assert.ok(n[0].title.includes('Mochi') && n[0].body.includes('3 tasks'), 'personal: name + tasks left');
assert.ok(!n.some(x => x.title.includes('streak')), 'no streak talk without a streak');
// food 3: hungry from day 4, death warnings on day 3+4 = STARVE_DAYS-1 hungry days -> day 7 is out of range, starving shows up
assert.ok(n.some(x => x.title.includes('starving') || x.title.includes('rumbling') || x.title.includes("hasn't eaten")), 'starving nudges once food runs out');
// all done today: nothing today
for (const t of s.tasks) s = completeTask(s, t.id, '2026-01-10')!.state;
n = planNudges(s, morning);
assert.ok(!n.some(x => x.at.getDate() === 10), 'quiet after finishing today');
// streak at risk tonight, broken tomorrow
s = { ...s, day: '2026-01-11', tasks: s.tasks.map(t => ({ ...t, streak: 4, lastDone: '2026-01-10' })) };
n = planNudges(s, new Date(2026, 0, 11, 8));
assert.ok(n.some(x => x.title.includes('4-day streak ends at midnight')), 'streak warning');
assert.ok(n.some(x => x.title.includes('4-day streak broke')), 'broken streak message');
// dead pet: one comeback nudge
assert.equal(planNudges({ ...s, pet: { ...s.pet, dead: true } }, morning).length, 1);
console.log('nudges pass');
