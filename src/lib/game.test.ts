import assert from 'node:assert';
import { newGame, advanceDays, completeTask, revive } from './game.ts';
let s = newGame('blob', 'Bob', '2026-01-01');
assert.equal(s.food, 3);
// do all 3 tasks day 1 -> +1 food
for (const id of ['focus','gym','water']) s = completeTask(s, id, '2026-01-01')!.state;
assert.equal(s.food, 4); assert.equal(s.xp, 115);
assert.equal(completeTask(s, 'gym', '2026-01-01'), null); // no double
// skip 5 days: eats 4 food, then 1 hungry day
s = advanceDays(s, '2026-01-06');
assert.equal(s.food, 0); assert.equal(s.pet.hungryDays, 1); assert.equal(s.tasks[0].streak, 0);
const lvl = s.pet.level;
s = advanceDays(s, '2026-01-20');
assert.ok(s.pet.dead); assert.equal(revive({ ...s, pet: { ...s.pet, dead: false } }), null); // only the dead revive
s = { ...s, xp: 600 }; s = revive(s)!; assert.equal(s.pet.level, 1); assert.equal(s.xp, 100);
// streak continues across consecutive days + milestone at 3
let g = newGame('cat','C','2026-02-01');
let r!: ReturnType<typeof completeTask> & {};
for (const d of ['2026-02-01','2026-02-02','2026-02-03']) { g = advanceDays(g, d); r = completeTask(g,'gym',d)!; g = r.state; }
assert.equal(r.reward.milestone, 3); assert.equal(g.tasks[1].streak, 3);
console.log('all game tests pass', lvl);

// Timed proof rules
{
  const { startRule, finishRule } = await import('./game.ts');
  assert.ok(startRule('water', 10));          // near-empty bottle can't start
  assert.equal(startRule('water', 80), null);
  assert.ok(startRule('read', null));
  assert.ok(finishRule('water', 80, 75));     // barely sipped (5 points)
  assert.equal(finishRule('water', 80, 68), null); // a real sip counts
  assert.equal(finishRule('water', 80, 30), null);
  assert.ok(finishRule('read', 40, 42));
  assert.equal(finishRule('read', 40, 52), null);
  assert.equal(finishRule('gym', null, null), null);
  console.log('session rules pass');
}

// Water litre goal
{
  const { addWater, newGame, waterToday } = await import('./game.ts');
  let g = newGame('blob', 'B', '2026-03-01');
  let r = addWater(g, 'water', 400, '2026-03-01');
  assert.equal(r.total, 400); assert.equal(r.reward, null);
  r = addWater(r.state, 'water', 700, '2026-03-01');
  assert.equal(r.total, 1100); assert.ok(r.reward);           // goal hit -> task complete
  assert.equal(r.state.tasks.find(t => t.id === 'water')!.lastDone, '2026-03-01');
  assert.equal(waterToday(r.state, '2026-03-02'), 0);          // resets next day
  console.log('water goal pass');
}

// Softlock + exploit fixes
{
  const { newGame, revive, removeTask, completeTask } = await import('./game.ts');
  let g = newGame('blob', 'B', '2026-04-01');
  g = { ...g, xp: 0, pet: { ...g.pet, dead: true, level: 0 }, tasks: g.tasks.map(t => ({ ...t, streak: 9 })) };
  const r = revive(g)!;
  assert.equal(r.pet.dead, false); assert.equal(r.xp, 0); assert.equal(r.tasks[0].streak, 0); // free revive costs streaks

  let h = newGame('blob', 'B', '2026-04-01');
  h = completeTask(h, 'water', '2026-04-01')!.state;
  h = removeTask(h, 'gym', '2026-04-01'); h = removeTask(h, 'focus', '2026-04-01');
  assert.equal(h.fedToday, true);                       // meal forfeited, not farmed
  console.log('softlock + exploit pass');
}

// Audit fixes
{
  const { newGame, advanceDays, completeTask, addTask, removeTask, DAILY_XP_CAP } = await import('./game.ts');
  // Streaks survive the night in any timezone (was broken west of UTC).
  for (const tz of ['America/New_York', 'Pacific/Honolulu', 'Asia/Kolkata', 'Pacific/Kiritimati']) {
    process.env.TZ = tz;
    let g = completeTask(newGame('blob', 'B', '2026-05-01'), 'gym', '2026-05-01')!.state;
    g = advanceDays(g, '2026-05-02');
    assert.equal(g.tasks[1].streak, 1, tz);
  }
  // Add/finish/delete farming stops at the daily cap.
  let f = newGame('blob', 'B', '2026-05-01'); let paid = 0;
  for (let i = 0; i < 30; i++) {
    f = addTask(f, 'gym', 'x'); const id = f.tasks.at(-1)!.id + i;
    f = { ...f, tasks: f.tasks.map((t, j) => (j === f.tasks.length - 1 ? { ...t, id } : t)) };
    const r = completeTask(f, id, '2026-05-01'); if (r) { f = r.state; paid++; }
    f = removeTask(f, id, '2026-05-01');
  }
  assert.equal(paid, DAILY_XP_CAP);
  // Deleting down to one easy task no longer earns the meal tomorrow.
  let d = removeTask(removeTask(newGame('blob', 'B', '2026-05-01'), 'gym'), 'focus');
  d = advanceDays(d, '2026-05-02');
  assert.equal(completeTask(d, 'water', '2026-05-02')!.reward.food, 0);
  // Clock set back a day can't redo a task.
  let c = completeTask(newGame('blob', 'B', '2026-05-02'), 'gym', '2026-05-02')!.state;
  assert.equal(completeTask(c, 'focus', '2026-05-01'), null);
  // A new pet left alone 4 days survives; 9 days kills it.
  assert.equal(advanceDays(newGame('blob', 'B', '2026-05-01'), '2026-05-05').pet.dead, false);
  assert.equal(advanceDays(newGame('blob', 'B', '2026-05-01'), '2026-05-09').pet.dead, true);
  console.log('audit fixes pass');
}

// Personal wake window
{
  const { wakeOpen, fmtTime } = await import('./game.ts');
  const at = (h: number, m = 0) => new Date(2026, 0, 1, h, m);
  assert.ok(wakeOpen(8 * 60, at(7, 40)));
  assert.ok(!wakeOpen(8 * 60, at(8, 1)));     // too late
  assert.ok(!wakeOpen(8 * 60, at(2, 0)));     // still up from last night
  assert.ok(wakeOpen(11 * 60, at(10)));       // night owl
  assert.equal(fmtTime(480), '8:00am'); assert.equal(fmtTime(750), '12:30pm');
  console.log('wake window pass');
}
