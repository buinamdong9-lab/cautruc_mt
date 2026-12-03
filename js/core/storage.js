/**
 * LocalStorage persistence for study progress, wrong answers, quiz history & theme.
 * Designed with clean API so Firebase Auth/Firestore sync can be plugged in later if needed.
 */
const STORAGE_KEY = 'ctmt_study_state_v1';

const DEFAULT_STATE = {
  theme: 'light',
  learnedOutline: [],
  hardOutline: [],
  completedExercises: [],
  hardExercises: [],
  wrongItems: [],
  quizHistory: []
};

let cache = null;

export function loadState() {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    cache = raw ? { ...DEFAULT_STATE, ...JSON.parse(raw) } : { ...DEFAULT_STATE };
  } catch {
    cache = { ...DEFAULT_STATE };
  }
  return cache;
}

export function saveState(next) {
  cache = { ...DEFAULT_STATE, ...next };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore quota errors gracefully
  }
  window.dispatchEvent(new CustomEvent('ctmt:state-changed', { detail: cache }));
  return cache;
}

export function toggleInList(key, id) {
  const s = loadState();
  const arr = Array.isArray(s[key]) ? [...s[key]] : [];
  const idx = arr.indexOf(id);
  if (idx >= 0) arr.splice(idx, 1);
  else arr.push(id);
  return saveState({ ...s, [key]: arr });
}

export function markCompletedExercise(exId) {
  const s = loadState();
  if (!s.completedExercises.includes(exId)) {
    return saveState({ ...s, completedExercises: [...s.completedExercises, exId] });
  }
  return s;
}

export function recordWrongItem({ id, type, topic, title, outlineId }) {
  const s = loadState();
  const list = [...(s.wrongItems || [])];
  const existing = list.find(x => x.id === id);
  if (existing) {
    existing.wrongCount = (existing.wrongCount || 1) + 1;
    existing.lastWrong = new Date().toISOString();
  } else {
    list.unshift({
      id, type, topic, title, outlineId: outlineId || '',
      wrongCount: 1,
      lastWrong: new Date().toISOString()
    });
  }
  return saveState({ ...s, wrongItems: list.slice(0, 60) });
}

export function clearWrongItem(id) {
  const s = loadState();
  return saveState({ ...s, wrongItems: (s.wrongItems || []).filter(x => x.id !== id) });
}

export function addQuizResult(entry) {
  const s = loadState();
  const hist = [entry, ...(s.quizHistory || [])].slice(0, 25);
  return saveState({ ...s, quizHistory: hist });
}

export function exportProgressJSON() {
  return JSON.stringify(loadState(), null, 2);
}

export function importProgressJSON(text) {
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object') throw new Error('Dữ liệu JSON không hợp lệ.');
  return saveState(parsed);
}

export function resetProgress() {
  return saveState({ ...DEFAULT_STATE, theme: loadState().theme });
}
