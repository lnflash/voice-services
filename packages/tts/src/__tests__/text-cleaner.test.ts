import { describe, it, expect } from 'vitest';
import { cleanTextForTTS, truncateText, estimateSpeechDuration } from '../utils/text-cleaner';

describe('text-cleaner', () => {
  describe('cleanTextForTTS', () => {
    it('converts dollar amounts to words', () => {
      expect(cleanTextForTTS('The price is $50')).toBe('The price is 50 dollars');
      expect(cleanTextForTTS('It costs $99.99')).toBe('It costs 99.99 dollars');
    });

    it('converts bitcoin symbol to words', () => {
      expect(cleanTextForTTS('I have ₿0.5')).toBe('I have 0.5 bitcoin');
    });

    it('converts currency abbreviations', () => {
      expect(cleanTextForTTS('Pay in USD')).toBe('Pay in U S D');
      expect(cleanTextForTTS('Send BTC')).toBe('Send bitcoin');
      expect(cleanTextForTTS('Price in EUR')).toBe('Price in euros');
      expect(cleanTextForTTS('Cost in GBP')).toBe('Cost in pounds');
    });

    it('converts @ and & to "and"', () => {
      expect(cleanTextForTTS('Tom & Jerry')).toBe('Tom and Jerry');
      expect(cleanTextForTTS('user@email')).toBe('user and email');
    });

    it('converts + to "plus"', () => {
      expect(cleanTextForTTS('2+2')).toBe('2 plus 2');
    });

    it('removes markdown formatting', () => {
      expect(cleanTextForTTS('**bold**')).toBe('bold');
      expect(cleanTextForTTS('__underline__')).toBe('underline');
      expect(cleanTextForTTS('`code`')).toBe('code');
    });

    it('removes emojis', () => {
      expect(cleanTextForTTS('Hello! 😀')).toBe('Hello!');
      expect(cleanTextForTTS('Great 🎉 news')).toBe('Great news');
    });

    it('removes special characters', () => {
      expect(cleanTextForTTS('Hello~World')).toBe('HelloWorld');
      expect(cleanTextForTTS('Test#Tag')).toBe('TestTag');
      expect(cleanTextForTTS('<html>')).toBe('html');
      expect(cleanTextForTTS('{json}')).toBe('json');
    });

    it('converts newlines to periods', () => {
      expect(cleanTextForTTS('Line one\nLine two')).toBe('Line one. Line two');
      expect(cleanTextForTTS('Para one\n\nPara two')).toBe('Para one. Para two');
    });

    it('collapses repeated punctuation', () => {
      expect(cleanTextForTTS('What!!!')).toBe('What!');
      expect(cleanTextForTTS('Really???')).toBe('Really?');
      expect(cleanTextForTTS('Wow....')).toBe('Wow.');
    });

    it('normalizes whitespace', () => {
      expect(cleanTextForTTS('Too   many   spaces')).toBe('Too many spaces');
      expect(cleanTextForTTS('  leading space')).toBe('leading space');
      expect(cleanTextForTTS('trailing space  ')).toBe('trailing space');
    });

    it('converts colons and semicolons to commas', () => {
      expect(cleanTextForTTS('Item: value')).toBe('Item, value');
      expect(cleanTextForTTS('First; second')).toBe('First, second');
    });

    it('handles complex text', () => {
      const input = '**Breaking news!** Price is $100 & rising! 🚀';
      const expected = 'Breaking news! Price is 100 dollars and rising!';
      expect(cleanTextForTTS(input)).toBe(expected);
    });

    it('handles empty string', () => {
      expect(cleanTextForTTS('')).toBe('');
    });

    it('handles whitespace only', () => {
      expect(cleanTextForTTS('   ')).toBe('');
    });

    it('removes dashes sequences', () => {
      expect(cleanTextForTTS('hello--world')).toBe('hello world');
      expect(cleanTextForTTS('a---b')).toBe('a b');
    });
  });

  describe('truncateText', () => {
    it('returns original text if shorter than max length', () => {
      expect(truncateText('Hello', 10)).toBe('Hello');
    });

    it('returns original text if equal to max length', () => {
      expect(truncateText('Hello', 5)).toBe('Hello');
    });

    it('truncates long text with ellipsis', () => {
      expect(truncateText('Hello World', 8)).toBe('Hello...');
    });

    it('handles very short max length', () => {
      expect(truncateText('Hello', 4)).toBe('H...');
    });

    it('handles empty string', () => {
      expect(truncateText('', 10)).toBe('');
    });
  });

  describe('estimateSpeechDuration', () => {
    it('estimates duration for simple text', () => {
      const text = 'One two three four five';
      const duration = estimateSpeechDuration(text, 150);
      expect(duration).toBe(2000);
    });

    it('estimates duration with default WPM', () => {
      const text = 'This is a test sentence';
      const duration = estimateSpeechDuration(text);
      expect(duration).toBeGreaterThan(0);
    });

    it('returns 0 for empty text', () => {
      expect(estimateSpeechDuration('')).toBe(0);
    });

    it('returns 0 for whitespace only', () => {
      expect(estimateSpeechDuration('   ')).toBe(0);
    });

    it('handles different WPM rates', () => {
      const text = 'One two three';
      const slow = estimateSpeechDuration(text, 100);
      const fast = estimateSpeechDuration(text, 200);
      expect(slow).toBeGreaterThan(fast);
    });
  });
});
