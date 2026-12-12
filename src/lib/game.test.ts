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
  const { newGame, advanceDays, completeTask, removeTask } = await import('./game.ts');
  // Streaks survive the night in any timezone (was broken west of UTC).
  for (const tz of ['America/New_York', 'Pacific/Honolulu', 'Asia/Kolkata', 'Pacific/Kiritimati']) {
    process.env.TZ = tz;
    let g = completeTask(newGame('blob', 'B', '2026-05-01'), 'gym', '2026-05-01')!.state;
    g = advanceDays(g, '2026-05-02');
    assert.equal(g.tasks[1].streak, 1, tz);
  }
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


// Honor logging: counts, half XP
{
  const { newGame, completeTask, fmtTime } = await import('./game.ts');
  const r = completeTask(newGame('blob', 'B', '2026-06-01'), 'gym', '2026-06-01', true)!;
  assert.equal(r.reward.xp, 20); assert.equal(r.state.tasks[1].streak, 1);
  assert.equal(fmtTime(480), '8:00am'); assert.equal(fmtTime(750), '12:30pm');
  console.log('honor pass');
}
{
  const { newGame, completeTask, dayStreak, streakWeek } = await import('./game.ts');
  let s = newGame('cat', 'M', '2026-03-01');
  assert.deepEqual(dayStreak(s, '2026-03-01'), { streak: 0, doneToday: false, atRisk: false });
  s = completeTask(s, 'gym', '2026-03-01')!.state;
  s = { ...s, day: '2026-03-02' };
  assert.deepEqual(dayStreak(s, '2026-03-02'), { streak: 1, doneToday: false, atRisk: true }, 'yesterday keeps it alive, at risk');
  s = completeTask(s, 'gym', '2026-03-02')!.state;
  assert.equal(dayStreak(s, '2026-03-02').streak, 2);
  assert.equal(dayStreak(s, '2026-03-04').streak, 0, 'skipped a day -> gone');
  assert.deepEqual(streakWeek(s, '2026-03-02').map(d => d.done), [false, false, false, false, false, true, true]);
  console.log('day streak pass');
}
{
  const { newGame, dayStreak } = await import('./game.ts');
  const old = { ...newGame('cat', 'M', '2026-03-05'), tasks: [{ id: 'g', kind: 'gym' as const, title: 'g', streak: 3, lastDone: '2026-03-04' }] };
  assert.equal(dayStreak(old, '2026-03-05').streak, 3, 'legacy save keeps its streak');
  console.log('legacy streak pass');
}
