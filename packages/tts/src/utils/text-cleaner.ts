const CURRENCY_PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\$(\d+(?:\.\d+)?)/g, '$1 dollars'],
  [/₿(\d+(?:\.\d+)?)/g, '$1 bitcoin'],
  [/USD/g, 'U S D'],
  [/BTC/g, 'bitcoin'],
  [/EUR/g, 'euros'],
  [/GBP/g, 'pounds'],
] as const;

const SYMBOL_REPLACEMENTS: ReadonlyArray<readonly [RegExp, string]> = [
  [/[@&]/g, ' and '],
  [/[+]/g, ' plus '],
  [/[=%]/g, ' '],
  [/[-]{2,}/g, ' '],
] as const;

const REMOVAL_PATTERNS: readonly RegExp[] = [
  /[\u{1F300}-\u{1F9FF}]/gu,
  /\*\*/g,
  /__|_/g,
  /`+/g,
  /[~^]/g,
  /[#*]/g,
  /[<>]/g,
  /[{}[\]]/g,
  /[|\\]/g,
  /[_$]/g,
] as const;

const WHITESPACE_PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\n\n/g, '. '],
  [/\n/g, '. '],
  [/[:;]/g, ','],
  [/\.{2,}/g, '.'],
  [/,{2,}/g, ','],
  [/\s+/g, ' '],
] as const;

function collapseRepeatedPunctuation(text: string): string {
  return text.replace(/[!?]{2,}/g, (match): string => match[0] ?? '');
}

export function cleanTextForTTS(text: string): string {
  let cleaned = text;

  for (const [pattern, replacement] of CURRENCY_PATTERNS) {
    cleaned = cleaned.replace(pattern, replacement);
  }

  for (const pattern of REMOVAL_PATTERNS) {
    cleaned = cleaned.replace(pattern, '');
  }

  for (const [pattern, replacement] of SYMBOL_REPLACEMENTS) {
    cleaned = cleaned.replace(pattern, replacement);
  }

  cleaned = collapseRepeatedPunctuation(cleaned);

  for (const [pattern, replacement] of WHITESPACE_PATTERNS) {
    cleaned = cleaned.replace(pattern, replacement);
  }

  cleaned = cleaned.replace(/^[.,;:!?\s]+/, '').replace(/[,;:\s]+$/, '');

  return cleaned.trim();
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }
  const truncateAt = maxLength - 3;
  return text.substring(0, truncateAt) + '...';
}

export function estimateSpeechDuration(text: string, wordsPerMinute = 150): number {
  const words = text.split(/\s+/).filter((w): boolean => w.length > 0);
  const minutes = words.length / wordsPerMinute;
  return Math.round(minutes * 60 * 1000);
}
