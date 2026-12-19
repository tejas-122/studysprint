export const STORAGE_KEY = 'studysprint.v1';
export const DEFAULT_GOAL = 8;
export const DAY = 86_400_000;

export function dateKey(date = new Date()) {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function dayNumber(key) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return NaN;

  const date = new Date(`${key}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || key !== date.toISOString().slice(0, 10)) return NaN;
  return date.getTime() / DAY;
}

export function daysBefore(key, days) {
  return new Date((dayNumber(key) - days) * DAY).toISOString().slice(0, 10);
}

export function validGoal(hours) {
  return Number.isFinite(hours) && hours > 0 && Number.isFinite(hours * 60);
}

export function validateSession({ date, subject, minutes, confidence }, today) {
  if (!Number.isFinite(dayNumber(date)) || date < '0001-01-01' || date > today) {
    return { field: 'date', message: 'Choose a valid date on or before today.' };
  }
  if (!subject.trim() || subject.trim().length > 60) {
    return { field: 'subject', message: 'Enter a subject from 1 to 60 characters.' };
  }
  if (!Number.isFinite(minutes) || minutes <= 0) {
    return { field: 'minutes', message: 'Enter a number of minutes greater than zero.' };
  }
  if (!Number.isInteger(confidence) || confidence < 1 || confidence > 5) {
    return { field: 'confidence', message: 'Choose a confidence rating from 1 to 5.' };
  }
  return null;
}

export function subjectKey(subject) {
  return subject.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
}

export function sortedSessions(sessions) {
  return [...sessions].sort((first, second) =>
    second.date.localeCompare(first.date) || second.createdAt - first.createdAt);
}

export function sampleState(today) {
  const examples = [
    [0, 'Maths', 55, 4],
    [0, 'English', 40, 4],
    [1, 'Maths', 50, 3],
    [2, 'History', 45, 4],
    [3, 'Science', 50, 2],
    [4, 'English', 25, 5],
    [5, 'Science', 30, 3],
    [6, 'History', 20, 4],
    [8, 'Maths', 45, 4],
    [10, 'Science', 30, 3],
  ];

  return {
    goalHours: DEFAULT_GOAL,
    sessions: examples.map(([days, subject, minutes, confidence], index) => ({
      id: `example-${index}`,
      date: daysBefore(today, days),
      subject,
      minutes,
      confidence,
      createdAt: examples.length - index,
      sample: true,
    })),
  };
}

export function summarize(sessions, goalHours, today) {
  const firstDay = daysBefore(today, 6);
  const throughToday = sortedSessions(sessions).filter(session => session.date <= today);
  const subjects = new Map();
  const weeklyDates = new Set();
  const studyDates = new Set();
  let weakest = null;
  let weeklyMinutes = 0;
  let weeklyCount = 0;

  for (const session of throughToday) {
    const key = subjectKey(session.subject);
    if (!subjects.has(key)) {
      subjects.set(key, { key, name: session.subject, lastDate: session.date, minutes: 0 });
    }
    const subject = subjects.get(key);
    if (!weakest || session.confidence < weakest.confidence) {
      weakest = { ...session, subject: subject.name };
    }

    studyDates.add(session.date);
    if (session.date >= firstDay) {
      weeklyMinutes += session.minutes;
      subject.minutes += session.minutes;
      weeklyDates.add(session.date);
      weeklyCount += 1;
    }
  }

  const todayNumber = dayNumber(today);
  const neglected = [...subjects.values()]
    .map(subject => ({ ...subject, daysAgo: todayNumber - dayNumber(subject.lastDate) }))
    .filter(subject => subject.daysAgo >= 3)
    .sort((first, second) => second.daysAgo - first.daysAgo || first.name.localeCompare(second.name))[0];

  let streak = 0;
  let streakDate = studyDates.has(today) ? today : daysBefore(today, 1);
  while (studyDates.has(streakDate)) {
    streak += 1;
    streakDate = daysBefore(streakDate, 1);
  }

  const targetMinutes = goalHours * 60;
  const difference = targetMinutes - weeklyMinutes;
  const roundingError = Number.EPSILON * Math.max(targetMinutes, weeklyMinutes) * 4;
  const remainingMinutes = difference > roundingError ? difference : 0;

  return {
    subjects,
    bars: [...subjects.values()]
      .filter(subject => subject.minutes > 0)
      .sort((first, second) => second.minutes - first.minutes || first.name.localeCompare(second.name)),
    weakest,
    neglected,
    weeklyMinutes,
    weeklyCount,
    weeklyDays: weeklyDates.size,
    weeklyDates,
    targetMinutes,
    remainingMinutes,
    progress: remainingMinutes === 0 ? 100 : Math.min(99, Math.floor(weeklyMinutes / targetMinutes * 100)),
    streak,
  };
}

export function findSessions(sessions, { subject, from, to }) {
  return sortedSessions(sessions).filter(session =>
    (!subject || subjectKey(session.subject) === subject) &&
    (!from || session.date >= from) &&
    (!to || session.date <= to));
}
