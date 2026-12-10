import type { StudyQuestion } from '../game/rules';

const KEY = 'alchenotes.deck.v1';

export const isUserCard = (q: StudyQuestion) => /^(custom|user_card)_/.test(q.id);

export function loadDeck(): { subject: string; questions: StudyQuestion[] } | null {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    const valid =
      typeof data?.subject === 'string' &&
      Array.isArray(data.questions) &&
      data.questions.length > 0 &&
      data.questions.every(
        (q: StudyQuestion) => q && typeof q.question === 'string' && Array.isArray(q.options)
      );
    return valid ? data : null;
  } catch {
    return null;
  }
}

export function saveDeck(subject: string, questions: StudyQuestion[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ subject, questions }));
  } catch {
    // Storage can be blocked or full; the game still works without saving
  }
}
