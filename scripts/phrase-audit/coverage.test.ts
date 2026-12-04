import { expect, test } from 'bun:test';
import audit from './phrases.json';
import coverage from './coverage.json';
import cards from './consolidated-cards.json';
import { getPhraseLogic } from '../../src/lib/phrase-logic';

const active = audit.phrases.filter((phrase) => phrase.is_active);
const activeById = new Map(active.map((phrase) => [phrase.id, phrase]));
const hanziOnly = (text: string) => text.replace(/[^\u3400-\u9fff]/g, '');

test('consolidates to 42 strategic dialogues preserving 464 vocabulary words and 45 radicals', () => {
  expect(active).toHaveLength(42);
  expect(cards).toHaveLength(42);
  expect(coverage.inventory).toHaveLength(509);
  expect(coverage.inventory.filter((card) => card.card_type === 'word')).toHaveLength(464);
  expect(coverage.inventory.filter((card) => card.card_type === 'radical')).toHaveLength(45);
  expect(new Set(coverage.inventory.map((card) => card.id)).size).toBe(509);
  expect(new Set(coverage.activePhraseIds)).toEqual(new Set(active.map((phrase) => phrase.id)));
});

for (const card of coverage.inventory) {
  test(`keeps explicit coverage for ${card.hanzi} (${card.id})`, () => {
    if (card.mode === 'radical-card') {
      expect(card.card_type).toBe('radical');
      expect(card.witnesses).toBeUndefined();
      return;
    }
    expect(card.witnesses?.length).toBeGreaterThan(0);
    for (const witness of card.witnesses ?? []) {
      const phrase = activeById.get(witness.phraseId);
      if (!phrase) throw new Error(`Missing active phrase ${witness.phraseId}`);
      const tokens = phrase.tokens.slice(witness.start, witness.end);
      if (card.mode === 'word') {
        expect(tokens).toEqual([card.hanzi]);
      } else if (card.mode === 'fixed-expression') {
        expect(hanziOnly(tokens.join(''))).toBe(hanziOnly(card.hanzi));
      } else if (card.mode === 'bound-component') {
        expect(tokens).toEqual([card.host]);
        expect(card.host).not.toBe(card.hanzi);
        const gloss = getPhraseLogic(phrase.id, phrase.hanzi)?.segments[witness.start]?.gloss;
        expect(gloss).toContain(`${card.hanzi}:`);
      } else if (card.mode === 'numeral-component') {
        expect(tokens).toEqual([card.unit]);
        const unit = audit.numeralUnits.find((unit) => unit.hanzi === card.unit);
        expect(unit?.components).toContain(card.hanzi);
      } else {
        throw new Error(`Unreviewed coverage class: ${card.mode}`);
      }
    }
  });
}

for (const sense of coverage.senses) {
  test(`practices the reviewed ${sense.hanzi} / ${sense.pinyin} sense ${sense.gloss}`, () => {
    expect(sense.witnesses.length).toBeGreaterThan(0);
    for (const witness of sense.witnesses) {
      const phrase = activeById.get(witness.phraseId);
      if (!phrase) throw new Error('Sense points at retired text');
      const segment = getPhraseLogic(phrase.id, phrase.hanzi)?.segments[witness.index];
      expect(segment?.hanzi).toBe(sense.hanzi);
      expect(segment?.gloss.startsWith(sense.gloss)).toBe(true);
    }
  });
}

for (const word of ['姑娘', '听说', '听', '得', '告诉', '件', '步', '电', '影', '电影', '找', '房子', '租', '套', '厨房', '房租', '租房公司', '办', '打电话', '电话', '让', '帮助', '喂', '间', '卧室', '客厅', '经理', '可能', '等', '包括', '水电费', '亲爱', '想', '方便', '巧', '热心', '合适', '新', '回信', '过去', '去年', '与', '雪', '下雪', '什么样', '请']) {
  test(`practices the complete newly supplied word ${word}`, () => {
    expect(active.some((phrase) => phrase.tokens.includes(word))).toBe(true);
  });
}

for (const radical of ['户', '豆', '疒', '冫', '月 (肉)', '饣']) {
  test(`preserves the learned radical ${radical} without authorizing unknown words`, () => {
    expect(coverage.inventory.some((card) => card.hanzi === radical && card.mode === 'radical-card')).toBe(true);
    expect(audit.learnedWords.includes(radical)).toBe(false);
  });
}

test('keeps the nine bound components distinct from independently practiced words', () => {
  expect(coverage.inventory.filter((card) => card.mode === 'bound-component').map((card) => card.hanzi).sort()).toEqual(['公', '员', '商', '店', '生', '糕', '蛋', '起', '身'].sort());
});

test('retains explanations for every archived ID and exact historical text', () => {
  const historical = audit.phrases.filter((phrase) => !phrase.is_active);
  expect(historical).toHaveLength(216);
  for (const phrase of historical) {
    expect(getPhraseLogic(phrase.id, phrase.hanzi)?.segments.map((segment) => segment.hanzi)).toEqual(phrase.tokens);
    expect(activeById.has(phrase.id)).toBe(false);
  }
});

test('the saved consolidated data agrees with every current explanation', () => {
  for (const card of cards) {
    const phrase = activeById.get(card.id);
    expect(phrase?.hanzi).toBe(card.hanzi);
    expect(phrase?.pinyin).toBe(card.pinyin);
    expect(phrase?.meaning).toBe(card.meaning);
    expect(getPhraseLogic(card.id, card.hanzi)?.segments.map((segment) => segment.hanzi)).toEqual(phrase?.tokens);
  }
});