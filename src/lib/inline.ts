import { downloads } from '../data/site.ts';

export interface InlinePart {
  text: string;
  target?: string;
  strong?: boolean;
}

export function inlineParts(value: string): InlinePart[] {
  const parts: InlinePart[] = [];
  const tokens =
    /\[([^\]\n]+)\]\((wiki(?:\/[a-z0-9-]+)?(?:#[a-z0-9-]+)?|#[a-z0-9-]+|https:\/\/[^\s)]+|nekogenix|neoforge)\)|\*\*([^*\n]+)\*\*/g;
  let offset = 0;
  for (const match of value.matchAll(tokens)) {
    if (match.index > offset)
      parts.push({ text: value.slice(offset, match.index) });
    if (match[3]) {
      parts.push({ text: match[3], strong: true });
    } else {
      const target = match[2]!;
      parts.push({
        text: match[1]!,
        target:
          target === 'nekogenix' || target === 'neoforge'
            ? downloads[target]
            : target,
      });
    }
    offset = match.index + match[0].length;
  }
  if (offset < value.length) parts.push({ text: value.slice(offset) });
  return parts;
}

export function inlineText(value: string): string {
  return inlineParts(value)
    .map((part) => part.text)
    .join('');
}
