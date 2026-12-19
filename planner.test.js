import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayNumber, daysBefore, findSessions, sampleState, summarize, validGoal, validateSession } from './planner.js';

const today = '2026-12-19';

function session(date, subject, minutes, confidence, createdAt = 0) {
  return { date, subject, minutes, confidence, createdAt };
}

test('the rolling week includes today and six prior dates across month and year boundaries', () => {
  const report = summarize([
    session('2027-01-02', 'Science', 55, 1),
    session('2027-01-01', 'Maths', 45, 4),
    session('2026-12-26', 'maths', 15, 3),
    session('2026-12-25', 'English', 90, 2),
  ], 2, '2027-01-01');

  assert.equal(report.weeklyMinutes, 60);
  assert.equal(report.weeklyCount, 2);
  assert.equal(report.weeklyDays, 2);
  assert.deepEqual(report.bars.map(({ name, minutes }) => [name, minutes]), [['Maths', 60]]);
  assert.equal(report.progress, 50);
  assert.equal(report.remainingMinutes, 60);
  assert.equal(report.weakest.subject, 'English');
});

test('revision becomes due three calendar days after the most recent session for a subject', () => {
  const earlier = [session('2026-12-16', 'Science', 30, 2), session('2026-12-17', 'English', 25, 4)];
  assert.equal(summarize(earlier, 8, today).neglected?.name, 'Science');
  assert.equal(summarize(earlier, 8, today).neglected?.daysAgo, 3);
  const updated = [...earlier, session(today, 'SCIENCE', 10, 4)];
  assert.equal(summarize(updated, 8, today).neglected, undefined);
});

test('a higher rating does not replace the lowest recorded confidence', () => {
  const science = session('2026-12-15', 'Science', 30, 2);
  const english = session('2026-12-16', 'English', 30, 3);
  const recentScience = session(today, 'Science', 40, 5);
  assert.equal(summarize([science, english, recentScience], 8, today).weakest.subject, 'Science');
  assert.equal(summarize([english, recentScience], 8, today).weakest.subject, 'English');
});

test('goal completion clamps at 100%, with fractional entries and a fractional goal', () => {
  const entries = [session(today, 'Science', 25.5, 3), session(today, 'Maths', 4.5, 5)];
  const met = summarize(entries, 0.5, today);
  assert.equal(met.progress, 100);
  assert.equal(met.remainingMinutes, 0);
  assert.equal(summarize(entries, 0.25, today).progress, 100);
});

test('history filters include the endpoints and preserve newest-first ordering', () => {
  const first = session(today, 'Computer Science', 30, 3, 1);
  const second = session(today, 'computer  science', 40, 4, 2);
  const third = session('2026-12-16', 'Computer Science', 20, 5, 3);
  const fourth = session('2026-12-15', 'Computer Science', 20, 5, 4);
  assert.deepEqual(
    findSessions([fourth, first, third, second], { subject: 'computer science', from: third.date, to: today }),
    [second, first, third],
  );
});

test('invalid dates, blanks, minutes, ratings and goals are rejected', () => {
  const valid = session(today, 'Science', 35.5, 2);
  for (const [field, value] of [
    ['date', '2026-02-29'], ['date', '2026-12-20'], ['date', ''],
    ['subject', '  '], ['minutes', -1], ['minutes', 0], ['minutes', Infinity],
    ['confidence', 2.5], ['confidence', 6], ['confidence', 0],
  ]) {
    assert.equal(validateSession({ ...valid, [field]: value }, today)?.field, field);
  }
  assert.equal(validateSession(valid, today), null);
  assert.ok(Number.isFinite(dayNumber('2028-02-29')));
  assert.equal(daysBefore('2027-01-01', 1), '2026-12-31');
  assert.equal(validGoal(0), false);
  assert.equal(validGoal(-3), false);
  assert.equal(validGoal(3.5), true);
});

test('sample records are fictional and relative to the first visit', () => {
  const { sessions, goalHours } = sampleState(today);
  const report = summarize(sessions, goalHours, today);
  assert.ok(sessions.every(entry => entry.sample));
  assert.equal(report.weeklyMinutes, 315);
  assert.equal(report.weeklyDays, 7);
  assert.equal(report.streak, 7);
  assert.equal(report.neglected.name, 'Science');
});

test('a streak can continue from yesterday and stops at a gap', () => {
  const entries = [
    session('2026-12-18', 'Science', 20, 4),
    session('2026-12-17', 'English', 20, 4),
    session('2026-12-15', 'English', 20, 4),
  ];
  assert.equal(summarize(entries, 8, today).streak, 2);
  assert.equal(summarize(entries, 8, '2026-12-20').streak, 0);
});
