import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRESET_DECKS,
  POTION_RECIPES,
  createInitialInventory,
  pickNextQuestion,
  recordQuestionOutcome,
  canBrewRecipe,
  calculateOrderPayout,
  parseReviewerText,
} from './rules';

test('initial inventory starts with 2 Ice Berries and 0 Dragon Scales', () => {
  const inv = createInitialInventory();
  assert.equal(inv.ice_berry, 2);
  assert.equal(inv.dragon_scale, 0);
});

test('spaced repetition prioritizes missed questions and clears needsPractice after 2 streak', () => {
  let deck = structuredClone(PRESET_DECKS.cs_oop.questions);
  const targetId = deck[2].id;

  // Player gets question 3 wrong
  deck = recordQuestionOutcome(deck, targetId, false);
  const missedCard = deck.find((q) => q.id === targetId)!;
  assert.equal(missedCard.wrongCount, 1);
  assert.equal(missedCard.needsPractice, true);
  assert.equal(missedCard.masteryStreak, 0);

  // Next question picker should prioritize the missed question when not blocked by lastQuestionId
  const nextPick = pickNextQuestion(deck, deck[0].id);
  assert.equal(nextPick.id, targetId);

  // Answer it right once -> still needsPractice until streak reaches 2
  deck = recordQuestionOutcome(deck, targetId, true);
  assert.equal(deck.find((q) => q.id === targetId)!.needsPractice, true);

  // Answer it right a second time -> mastered! needsPractice becomes false
  deck = recordQuestionOutcome(deck, targetId, true);
  assert.equal(deck.find((q) => q.id === targetId)!.needsPractice, false);
  assert.equal(deck.find((q) => q.id === targetId)!.masteryStreak, 2);
});

test('canBrewRecipe validates Cooling Elixir ingredients (2 Ice Berries + 1 Dragon Scale)', () => {
  const coolingRecipe = POTION_RECIPES.find((r) => r.id === 'cooling_elixir')!;
  assert.equal(canBrewRecipe({ ice_berry: 2, dragon_scale: 0 }, coolingRecipe), false);
  assert.equal(canBrewRecipe({ ice_berry: 2, dragon_scale: 1 }, coolingRecipe), true);
});

test('calculateOrderPayout scales with star rating and Golden Cauldron upgrade', () => {
  assert.equal(calculateOrderPayout(100, 5, false), 100);
  assert.equal(calculateOrderPayout(100, 5, true), 125);
  assert.equal(calculateOrderPayout(100, 3, true), 70);
});

test('parseReviewerText parses pipe and comma separated flashcards into StudyQuestions', () => {
  const raw = `
    Question, Answer
    What is polymorphism? | The ability of different objects to respond to the same method call
    What is recursion?, A function that calls itself until a base case is reached
  `;
  const questions = parseReviewerText(raw, 'Midterm Exam');
  assert.equal(questions.length, 2);
  assert.equal(questions[0].subject, 'Midterm Exam');
  assert.equal(questions[0].options.length, 4);
  assert.equal(questions[0].correctAnswer, 'The ability of different objects to respond to the same method call');
});

test('import keeps commas inside questions and answers', () => {
  const [a, b, c] = parseReviewerText(
    'In Java, which keyword stops inheritance?, final\n"Name two, please","a, b"\nPrimary colors? | red, blue, yellow'
  );
  assert.equal(a.question, 'In Java, which keyword stops inheritance?');
  assert.equal(a.correctAnswer, 'final');
  assert.equal(b.correctAnswer, 'a, b');
  assert.equal(c.correctAnswer, 'red, blue, yellow');
});

test('imported True/False checks are mixed and match their text', () => {
  const cards = parseReviewerText('Q one | alpha\nQ two | beta\nQ three | gamma\nQ four | delta');
  assert.equal(cards.filter((c) => c.tfAnswer).length, 2);
  for (const c of cards) {
    assert.equal(c.tfStatement.includes(`"${c.correctAnswer}"`), c.tfAnswer);
  }
});

test('hint never shows the whole answer', () => {
  const [card] = parseReviewerText('Parent keyword? | super');
  assert.ok(!card.hint.includes('super'));
});

test('two missed cards do not crowd out the rest of the deck', () => {
  let deck = structuredClone(PRESET_DECKS.cs_oop.questions);
  deck = recordQuestionOutcome(deck, 'cs_1', false);
  deck = recordQuestionOutcome(deck, 'cs_2', false);
  const recent: string[] = [];
  for (let n = 0; n < 6; n++) recent.push(pickNextQuestion(deck, recent).id);
  assert.ok(new Set(recent).size >= 3);
});

test('wrong choices vary between imported cards', () => {
  const text = Array.from({ length: 12 }, (_, i) => `Question ${i}? | answer${i}`).join('\n');
  const cards = parseReviewerText(text);
  const wrongSets = new Set(
    cards.map((c) => c.options.filter((o) => o !== c.correctAnswer).sort().join())
  );
  assert.ok(wrongSets.size > 3);
  for (const c of cards) assert.equal(new Set(c.options).size, 4);
});
