import { describe, expect, test } from 'bun:test';
import audit from './phrases.json';

const hanziOnly = (text: string) => text.replace(/[^\u3400-\u9fff]/g, '');
const learned = new Set(audit.learnedWords);
const numerals = new Set(audit.numeralUnits.map((unit) => unit.hanzi));

describe('Phrase vocabulary audit', () => {
  test('keeps 146 historical phrases and 70 consolidated contexts distinct', () => {
    expect(audit.phrases).toHaveLength(216);
    expect(new Set(audit.phrases.map((phrase) => phrase.id)).size).toBe(216);
    expect(audit.phrases.filter((phrase) => phrase.is_active)).toHaveLength(70);
    expect(audit.phrases.filter((phrase) => !phrase.is_active)).toHaveLength(146);
  });

  test('distinguishes learned 只 zhǐ only from 只 zhī animal classifier', () => {
    expect(audit.learnedWordSenses.filter((word) => word.hanzi === '只').map((word) => [word.pinyin, word.sense])).toEqual([
      ['zhī', 'animal-classifier'], ['zhǐ', 'only'],
    ]);
    const phrase = audit.phrases.find((item) => item.id === 'bd4a6b36-7dcf-47df-a297-376357bd68bc');
    expect(phrase?.tokens).toEqual(['我', '只', '喝', '茶']);
    expect(phrase?.pinyin).toBe('Wǒ zhǐ hē chá.');
    expect(audit.learnedWordSenses[0].cardId).toBe('4c4c2e32-5b6f-4814-b782-bc9e0c1a3e5b');
  });

  test('practices the health and routine vocabulary in phrases', () => {
    for (const word of ['看病', '还是', '吧', '锻炼', '请假条', '开刀', '化验', '请假条']) {
      expect(learned.has(word)).toBe(true);
    }
    for (const word of ['看病', '还是', '吧', '锻炼', '请假条', '开刀', '化验']) {
      expect(audit.phrases.some((phrase) => phrase.tokens.includes(word))).toBe(true);
    }
  });

  for (const word of ['颜色', '耐心', '事儿']) {
    test(`includes the newly learned complete word ${word} in a phrase`, () => {
      expect(learned.has(word)).toBe(true);
      expect(audit.phrases.some((phrase) => phrase.tokens.includes(word))).toBe(true);
    });
  }

  test('practices 家 as a classifier for a commercial establishment', () => {
    const phrase = audit.phrases.find((item) => item.id === '335ca943-5a14-42f0-b1af-5869a7f903e7');
    expect(phrase?.tokens.slice(0, 3)).toEqual(['这', '家', '商店']);
  });

  for (const phrase of audit.phrases) {
    test(`uses complete learned words: ${phrase.id}`, () => {
      expect(phrase.tokens.every((word) => learned.has(word) || numerals.has(word))).toBe(true);
      expect(hanziOnly(phrase.tokens.join(''))).toBe(hanziOnly(phrase.hanzi));
      for (const word of audit.forbiddenLexicalCompounds) {
        expect(phrase.hanzi.includes(word)).toBe(false);
      }
    });
  }

  test('does not authorize 大家 from 大 and 家', () => {
    expect(learned.has('大')).toBe(true);
    expect(learned.has('家')).toBe(true);
    expect(learned.has('大家')).toBe(false);
    expect(audit.phrases.some((phrase) => phrase.hanzi.includes('大家'))).toBe(false);
  });

  test('does not extract 怕 from 恐怕', () => {
    expect(learned.has('恐怕')).toBe(true);
    expect(learned.has('怕')).toBe(false);
    expect(audit.phrases.flatMap((phrase) => phrase.tokens).includes('怕')).toBe(false);
  });

  test('allows 教 and 教授 separately, and confirmed 学习', () => {
    for (const word of ['教', '教授', '学习']) expect(learned.has(word)).toBe(true);
    expect(audit.phrases.some((phrase) => phrase.tokens.includes('学习'))).toBe(true);
  });

  test('composed numerals use only learned components without expanding the vocabulary', () => {
    expect(audit.numeralUnits.map((unit) => unit.hanzi)).toEqual(['十二', '七十九', '一九九八', '十四', '一块钱', '十毛钱', '一毛钱', '十分钱', '一百']);
    for (const unit of audit.numeralUnits) {
      expect(unit.components.join('')).toBe(unit.hanzi);
      expect(unit.components.every((component) => learned.has(component))).toBe(true);
      expect(learned.has(unit.hanzi)).toBe(false);
    }
    expect(numerals.has('大家')).toBe(false);
  });
});