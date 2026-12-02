import { normalizeText } from "./normalize-text";

// A word starts with a letter or digit: a leading mark is a leftover, like the
// variation selector of an emoji such as ❤️.
const WORD_REGEX = /[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’ʼ-][\p{L}\p{M}\p{N}]+)*/gu;

export function tokenize(text: string): string[] {
  const normalized = normalizeText(text);
  return normalized.match(WORD_REGEX) ?? [];
}
