/**
 * Rough token estimate for a piece of text.
 *
 * Real tokenizers differ per model and are too big to ship to the browser
 * for a quick estimate, so this uses a simple rule of thumb that lands close
 * for English prose and code:
 *
 * - a word of letters costs about one token per 4 characters (at least 1)
 * - a run of digits costs about one token per 3 digits
 * - every punctuation or symbol character costs one token
 * - every CJK character costs one token
 * - whitespace is free, except that each line break costs one token
 *
 * Treat the result as an estimate within roughly 15 to 25 percent.
 */

const CHARS_PER_WORD_TOKEN = 4;
const DIGITS_PER_TOKEN = 3;

// Han, Hiragana, Katakana and Hangul.
const CJK = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]/u;
const LETTER = /\p{L}|\p{M}/u;
const DIGIT = /\p{N}/u;

export function estimateTokens(text: string): number {
  if (text.length === 0) return 0;

  let tokens = 0;
  let wordLength = 0;
  let digitLength = 0;

  const flushWord = () => {
    if (wordLength > 0) {
      tokens += Math.max(1, Math.ceil(wordLength / CHARS_PER_WORD_TOKEN));
      wordLength = 0;
    }
  };
  const flushDigits = () => {
    if (digitLength > 0) {
      tokens += Math.ceil(digitLength / DIGITS_PER_TOKEN);
      digitLength = 0;
    }
  };

  for (const char of text) {
    if (CJK.test(char)) {
      flushWord();
      flushDigits();
      tokens += 1;
    } else if (LETTER.test(char)) {
      flushDigits();
      wordLength += 1;
    } else if (DIGIT.test(char)) {
      flushWord();
      digitLength += 1;
    } else if (char === "\n") {
      flushWord();
      flushDigits();
      tokens += 1;
    } else if (/\s/u.test(char)) {
      flushWord();
      flushDigits();
    } else {
      flushWord();
      flushDigits();
      tokens += 1;
    }
  }
  flushWord();
  flushDigits();

  return tokens;
}
