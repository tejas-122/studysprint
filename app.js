import {
  STORAGE_KEY, dateKey, daysBefore, findSessions, sampleState,
  sortedSessions, subjectKey, summarize, validGoal, validateSession,
} from './planner.js';

const byId = id => document.getElementById(id);
const sessionDialog = byId('session-dialog');
const goalDialog = byId('goal-dialog');
const confirmation = byId('confirm-dialog');
const sessionForm = byId('session-form');
const goalForm = byId('goal-form');
const dateInput = sessionForm.elements.namedItem('date');
const subjectFilter = byId('filter-subject');
const fromFilter = byId('filter-from');
const toFilter = byId('filter-to');
const toast = byId('toast');
const numberFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
const compactNumber = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const shortDate = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const fullDate = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

const weekday = new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' });
const palette = ['#37ac96', '#9077ed', '#f6bd4a', '#fa7958', '#5797dc', '#ce6da4', '#8ca453'];
const subjectColors = new Map();

let today = dateKey();
let storageAvailable = true;
let state = readState();
let editingId = null;
let pendingConfirmation = null;
let toastTimer;

if (!state) {
  state = sampleState(today);
  saveState();
}

function readState() {
  if (!storageAvailable) return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const stored = JSON.parse(raw);
    if (!validGoal(stored.goalHours) || !Array.isArray(stored.sessions) ||
        !stored.sessions.every(session => typeof session?.id === 'string' &&
          typeof session.subject === 'string' && Number.isFinite(session.createdAt) &&
          !validateSession(session, '9999-12-31'))) {
      throw new Error('Invalid planner data');
    }
    return stored;
  } catch {
    storageAvailable = false;
    return null;
  }
}

function saveState() {
  if (!storageAvailable) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    storageAvailable = false;
  }
}

async function commit(update) {
  const apply = () => {
    const current = readState() ?? state;
    const next = update(current);
    state = next ?? current;
    if (next) saveState();
    render();
    return Boolean(next);
  };

  return navigator.locks && storageAvailable ? navigator.locks.request(STORAGE_KEY, apply) : apply();
}

function escape(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function icon(name) {
  return `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
}

function duration(totalMinutes) {
  if (totalMinutes > 60_000) return `${compactNumber.format(totalMinutes / 60)}h`;
  if (totalMinutes > 0 && totalMinutes < 0.005) return '<0.01m';
  const rounded = Math.round(totalMinutes * 100) / 100;
  const hours = Math.floor(rounded / 60);
  const minutes = rounded - hours * 60;
  if (!hours) return `${numberFormat.format(minutes)}m`;
  return minutes ? `${numberFormat.format(hours)}h ${numberFormat.format(minutes)}m` : `${numberFormat.format(hours)}h`;
}

function displayDate(key, formatter = fullDate) {
  return formatter.format(new Date(`${key}T00:00:00Z`));
}

function weekLabel() {
  const start = daysBefore(today, 6);
  if (start.slice(0, 4) !== today.slice(0, 4)) {
    return `${displayDate(start)} – ${displayDate(today)}`;
  }
  if (start.slice(0, 7) === today.slice(0, 7)) {
    return `${displayDate(start, shortDate)}–${Number(today.slice(8))}, ${today.slice(0, 4)}`;
  }
  return `${displayDate(start, shortDate)} – ${displayDate(today)}`;
}

function render() {
  const summary = summarize(state.sessions, state.goalHours, today);
  byId('date-range').textContent = weekLabel();
  byId('storage-warning').hidden = storageAvailable;
  byId('local-note').hidden = !storageAvailable;
  byId('sample-panel').hidden = !state.sessions.some(session => session.sample);
  dateInput.max = today;
  assignSubjectColors();
  renderSummary(summary);
  renderAlerts(summary);
  renderChart(summary);
  renderFilters();
  renderHistory();
}

function assignSubjectColors() {
  // Rebuild from the same data on refresh, independent of the chart's sort order.
  subjectColors.clear();
  const entries = [...state.sessions].sort((a, b) => a.createdAt - b.createdAt);
  for (const session of entries) {
    const key = subjectKey(session.subject);
    if (subjectColors.has(key)) continue;
    const index = subjectColors.size;
    subjectColors.set(key, palette[index] ?? `hsl(${index * 137.5 % 360} 56% 55%)`);
  }
}

function renderSummary({ weeklyMinutes, weeklyCount, weeklyDates, targetMinutes, remainingMinutes, progress, streak }) {
  byId('weekly-minutes').textContent = duration(weeklyMinutes);
  byId('weekly-activity').textContent = `${weeklyCount} ${weeklyCount === 1 ? 'session' : 'sessions'}`;
  byId('weekly-target').textContent = `of ${duration(targetMinutes)}`;
  byId('goal-remaining').textContent = remainingMinutes ? `${duration(remainingMinutes)} to go` : 'Weekly goal reached';
  byId('goal-percent').textContent = `${progress}%`;
  const progressBar = byId('goal-progress');
  progressBar.setAttribute('aria-valuenow', progress);
  progressBar.setAttribute('aria-valuetext', `${duration(weeklyMinutes)} of ${duration(targetMinutes)} studied`);
  byId('goal-fill').style.width = `${progress}%`;

  byId('streak-title').textContent = `${streak} ${streak === 1 ? 'day' : 'days'}`;
  byId('streak-days').innerHTML = Array.from({ length: 7 }, (_, index) => {
    const date = daysBefore(today, 6 - index);
    const studied = weeklyDates.has(date);
    const label = `${displayDate(date)}, ${studied ? 'studied' : 'no sessions'}`;
    return `<li>
      <button type="button" data-action="day" data-date="${date}" aria-label="View ${label}" title="${label}"
        ${date === today ? 'aria-current="date"' : ''}>
        <time datetime="${date}">${displayDate(date, weekday)}</time>
        <span class="day-mark${studied ? ' studied' : ''}">${studied ? icon('check') : ''}</span>
      </button>
    </li>`;
  }).join('');
}

function alertItem(symbol, title, detail) {
  return `<div class="alert-item">
    <span class="alert-icon ${symbol}">${icon(symbol)}</span>
    <div><strong>${escape(title)}</strong><p>${escape(detail)}</p></div>
  </div>`;
}

function renderAlerts({ neglected, remainingMinutes, subjects, weakest }) {
  let revision = alertItem('clock', 'Revision reminders', 'Log a session to start tracking revision.');
  if (neglected) {
    revision = alertItem('clock', `Time to revise ${neglected.name}`, `Last studied ${neglected.daysAgo} days ago.`);
  } else if (subjects.size) {
    revision = alertItem('check', 'Revision is up to date', 'You’ve studied every subject in the last 3 days.');
  }
  const goal = remainingMinutes
    ? alertItem('target', 'Weekly target', `You’re ${duration(remainingMinutes)} short of your 7-day goal.`)
    : alertItem('check', 'Weekly goal reached', 'You’ve met your study target for the last 7 days.');
  byId('alerts').innerHTML = revision + goal;
  let confidence = 'Rate a session to see which subject needs practice.';
  if (weakest) {
    const sameYear = weakest.date.slice(0, 4) === today.slice(0, 4);
    const date = displayDate(weakest.date, sameYear ? shortDate : fullDate);
    confidence = `You rated ${weakest.subject} ${weakest.confidence}/5 on ${date}.`;
  }
  byId('weakest').innerHTML = `<div class="alert-item">
    <span class="alert-icon dip">${icon('dip')}</span>
    <div><strong id="confidence-heading">Lowest confidence</strong><p>${escape(confidence)}</p></div>
  </div>`;
}

function renderChart({ bars, weeklyMinutes }) {
  if (!bars.length) {
    byId('chart').innerHTML = `<div class="chart-empty">
      ${icon('book')}<p>Log a session from the last 7 days to see your study time here.</p>
    </div>`;
    return;
  }

  let offset = 0;
  const segments = [];
  const rows = bars.map(({ key, name, minutes }) => {
    const color = subjectColors.get(key);
    const share = minutes / weeklyMinutes * 100;
    const gap = bars.length === 1 ? 0 : Math.min(0.65, share / 8);
    segments.push(`<circle data-action="subject" data-key="${escape(key)}" cx="50" cy="50" r="42" pathLength="100" stroke="${color}"
      stroke-dasharray="${share - gap} 100" stroke-dashoffset="${-offset - gap / 2}"/>`);
    offset += share;
    const percent = share < 0.5 ? '&lt;1%' : `${Math.round(share)}%`;
    return `<li>
      <button type="button" class="chart-row" data-action="subject" data-key="${escape(key)}"
        title="Show ${escape(name)} sessions from the last 7 days" aria-controls="history">
        <span class="subject-dot" style="--subject-color:${color}"></span>
        <span class="chart-name">${escape(name)}</span>
        <span class="chart-time">${escape(duration(minutes))}</span>
        <span class="chart-share">${percent}</span>
      </button>
    </li>`;
  });
  byId('chart').innerHTML = `
    <div class="ring">
      <svg viewBox="0 0 100 100" aria-hidden="true" stroke-width="14" fill="none">${segments.join('')}</svg>
      <div><strong>${escape(duration(weeklyMinutes))}</strong><span>Total time</span></div>
    </div>
    <ul class="chart-rows" aria-label="Filter session history by subject for the last seven days">${rows.join('')}</ul>`;
}

// Each subject has one segment and one keyboard-accessible button in the legend.
const chart = byId('chart');
function highlightSubject(event) {
  const key = event.target.closest('[data-action="subject"]')?.dataset.key;
  for (const item of chart.querySelectorAll('[data-action="subject"]')) {
    item.classList.toggle('highlighted', item.dataset.key === key);
  }
}

chart.addEventListener('pointerover', highlightSubject);
chart.addEventListener('pointerleave', highlightSubject);
chart.addEventListener('focusin', highlightSubject);
chart.addEventListener('focusout', () => {
  for (const item of chart.querySelectorAll('.highlighted')) item.classList.remove('highlighted');
});

function renderFilters() {
  const selected = subjectFilter.value;
  const selectedLabel = subjectFilter.selectedOptions[0]?.textContent;
  const names = new Map();
  for (const { subject } of sortedSessions(state.sessions)) {
    const key = subjectKey(subject);
    if (!names.has(key)) names.set(key, subject);
  }
  const options = [...names.entries()].sort((first, second) => first[1].localeCompare(second[1]));
  const filterOptions = options.map(([key, name]) => new Option(name, key));
  if (selected && !names.has(selected)) filterOptions.push(new Option(selectedLabel, selected));
  subjectFilter.replaceChildren(new Option('All subjects', ''), ...filterOptions);
  subjectFilter.value = selected;
  byId('subject-suggestions').replaceChildren(...options.map(([, name]) => new Option('', name)));
}

function renderHistory() {
  const filters = { subject: subjectFilter.value, from: fromFilter.value, to: toFilter.value };
  const rangeIsReversed = filters.from && filters.to && filters.from > filters.to;
  const entries = rangeIsReversed ? [] : findSessions(state.sessions, filters);
  const filterCount = Object.values(filters).filter(Boolean).length;
  const total = state.sessions.length;

  byId('filter-error').hidden = !rangeIsReversed;
  byId('filter-count').hidden = !filterCount;
  byId('filter-count').textContent = filterCount;
  byId('session-count').textContent = filterCount
    ? `${entries.length} of ${total} sessions`
    : `${total} saved ${total === 1 ? 'session' : 'sessions'}`;
  byId('history-table').hidden = !entries.length;

  const empty = byId('history-empty');
  empty.hidden = Boolean(entries.length);
  if (!entries.length) {
    empty.innerHTML = total
      ? `<strong>No matching sessions</strong><p>Try changing the subject or date range.</p><button class="text-button" type="button" data-action="reset-filters">Clear filters</button>`
      : `<strong>No study sessions yet</strong><p>Your saved sessions will appear here.</p><button class="button primary" type="button" data-action="add">${icon('plus')}Log a session</button>`;
  }

  byId('session-rows').innerHTML = entries.map(session => {
    const subject = escape(session.subject);
    const id = escape(session.id);
    return `<tr>
      <th scope="row" class="subject-cell">
        <span class="subject-label"><span class="subject-dot" style="--subject-color:${subjectColors.get(subjectKey(session.subject))}"></span>${subject}</span>
      </th>
      <td class="session-date"><time datetime="${session.date}">${displayDate(session.date)}</time></td>
      <td class="session-time">${escape(duration(session.minutes))}</td>
      <td class="session-confidence">
        <span class="rating-badge" aria-label="${session.confidence} out of 5 confidence">
          <span class="rating-dots" aria-hidden="true">${'<i class="rated"></i>'.repeat(session.confidence)}${'<i></i>'.repeat(5 - session.confidence)}</span>
          ${session.confidence}/5
        </span>
      </td>
      <td class="session-actions">
        <button class="icon-button" type="button" data-action="edit" data-id="${id}" aria-label="Edit ${subject} session" title="Edit session">${icon('edit')}</button>
        <button class="icon-button delete-button" type="button" data-action="delete" data-id="${id}" aria-label="Delete ${subject} session" title="Delete session">${icon('trash')}</button>
      </td>
    </tr>`;
  }).join('');
}

function notify(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('visible');
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 3000);
}

function refreshDate() {
  const now = dateKey();
  if (now !== today) {
    today = now;
    render();
  }
}

function openSession(session) {
  refreshDate();
  editingId = session?.id ?? null;
  sessionForm.reset();
  for (const field of sessionForm.querySelectorAll('input')) field.setCustomValidity('');
  byId('session-title').textContent = session ? 'Edit study session' : 'Log a study session';
  sessionForm.elements.namedItem('subject').value = session?.subject ?? '';
  dateInput.value = session?.date ?? today;
  sessionForm.elements.namedItem('minutes').value = session?.minutes ?? '';
  sessionForm.elements.namedItem('confidence').value = session?.confidence ?? '';
  sessionDialog.showModal();
}

function openGoal() {
  const hours = goalForm.elements.namedItem('hours');
  hours.setCustomValidity('');
  hours.value = state.goalHours;
  goalDialog.showModal();
}

function confirmAction({ title, detail, button, run }) {
  pendingConfirmation = run;
  byId('confirm-title').textContent = title;
  byId('confirm-text').textContent = detail;
  byId('confirm-submit').textContent = button;
  confirmation.showModal();
}

sessionForm.addEventListener('submit', async event => {
  event.preventDefault();
  refreshDate();
  const values = new FormData(sessionForm);
  const entry = {
    date: values.get('date'),
    subject: values.get('subject').trim().replace(/\s+/g, ' '),
    minutes: Number(values.get('minutes')),
    confidence: Number(values.get('confidence')),
  };
  const error = validateSession(entry, today);
  if (error) {
    const field = error.field === 'confidence' ? sessionForm.querySelector('[name="confidence"]') : sessionForm.elements.namedItem(error.field);
    field.setCustomValidity(error.message);
    field.reportValidity();
    return;
  }
  const isEdit = editingId !== null;
  const id = editingId ?? globalThis.crypto.randomUUID?.() ?? `session-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  sessionDialog.close();
  const saved = await commit(current => {
    if (isEdit && !current.sessions.some(session => session.id === id)) return null;
    const sessions = isEdit
      ? current.sessions.map(session => session.id === id ? { ...session, ...entry, sample: false } : session)
      : [{ ...entry, id, createdAt: Date.now(), sample: false }, ...current.sessions];
    return { ...current, sessions };
  });
  if (isEdit) {
    const editButton = [...document.querySelectorAll('[data-action="edit"]')].find(button => button.dataset.id === id);
    (editButton ?? byId('filter-toggle')).focus();
  }
  if (saved) notify(isEdit ? 'Session updated.' : 'Session saved.');
  else notify('This session was already removed.');
});

goalForm.addEventListener('submit', async event => {
  event.preventDefault();
  const hours = goalForm.elements.namedItem('hours');
  const goalHours = hours.valueAsNumber;
  if (!validGoal(goalHours)) {
    hours.setCustomValidity('Enter a number of hours greater than zero.');
    hours.reportValidity();
    return;
  }
  goalDialog.close();
  await commit(current => ({ ...current, goalHours }));
  notify('Weekly goal updated.');
});

for (const form of [sessionForm, goalForm]) {
  form.addEventListener('input', event => {
    if (event.target.name === 'confidence') {
      sessionForm.querySelector('[name="confidence"]').setCustomValidity('');
    } else {
      event.target.setCustomValidity('');
    }
  });
}

byId('confirm-form').addEventListener('submit', event => {
  event.preventDefault();
  confirmation.close();
  const run = pendingConfirmation;
  pendingConfirmation = null;
  run?.();
});

function editOrDeleteSession(button) {
  const session = state.sessions.find(entry => entry.id === button.dataset.id);
  if (!session) return;
  if (button.dataset.action === 'edit') {
    openSession(session);
    return;
  }
  confirmAction({
    title: 'Delete this session?',
    detail: `Remove ${session.subject} on ${displayDate(session.date)} from your study history.`,
    button: 'Delete session',
    run: async () => {
      await commit(current => ({ ...current, sessions: current.sessions.filter(entry => entry.id !== session.id) }));
      byId('filter-toggle').focus();
      notify('Session deleted.');
    },
  });
}

document.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  switch (button.dataset.action) {
    case 'add':
      openSession();
      break;
    case 'goal':
      openGoal();
      break;
    case 'edit':
    case 'delete':
      editOrDeleteSession(button);
      break;
    case 'close':
      button.closest('dialog').close();
      break;
    case 'filters':
      showFilters(byId('filters').hidden);
      break;
    case 'subject':
    case 'day':
      subjectFilter.value = button.dataset.key ?? '';
      fromFilter.value = button.dataset.date ?? daysBefore(today, 6);
      toFilter.value = button.dataset.date ?? today;
      showFilters(true);
      renderHistory();
      location.hash = 'history';
      byId('history').scrollIntoView();
      byId('filter-toggle').focus({ preventScroll: true });
      break;
    case 'reset-filters':
      for (const filter of [subjectFilter, fromFilter, toFilter]) filter.value = '';
      renderHistory();
      if (button.closest('#history-empty')) byId('filter-toggle').focus();
      break;
    case 'samples':
      confirmAction({
        title: 'Clear sample sessions?',
        detail: 'Remove the fictional sessions that came with StudySprint.',
        button: 'Clear samples',
        run: async () => {
          await commit(current => ({ ...current, sessions: current.sessions.filter(entry => !entry.sample) }));
          document.querySelector('[data-action="add"]').focus();
          notify('Sample sessions cleared.');
        },
      });
      break;
  }
});

for (const filter of [subjectFilter, fromFilter, toFilter]) filter.addEventListener('input', renderHistory);

function showFilters(visible) {
  byId('filters').hidden = !visible;
  byId('filter-toggle').setAttribute('aria-expanded', String(visible));
}

function updateNavigation() {
  const section = location.hash === '#history' ? '#history' : '#overview';
  for (const link of document.querySelectorAll('.navigation a')) {
    if (link.hash === section) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

window.addEventListener('hashchange', updateNavigation);
window.addEventListener('storage', event => {
  if (event.key === STORAGE_KEY) {
    state = readState() ?? { goalHours: state.goalHours, sessions: [] };
    render();
  }
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refreshDate();
});
setInterval(refreshDate, 60_000);

render();
updateNavigation();
