export type SearchRecord = {
  url: string;
  path: string;
  title: string;
  aliases: string[];
  commands: string[];
  text: string;
};

function normalize(value: string): string {
  return value.normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');
}

function canonicalize(value: string): string {
  return normalize(value).replaceAll('厨锅', '炖锅');
}

export function search(index: SearchRecord[], query: string): SearchRecord[] {
  const literal = normalize(query);
  if (!literal) return [];

  const phrase = canonicalize(query);
  const terms = phrase.split(' ');
  const matches: { record: SearchRecord; score: number }[] = [];

  for (const record of index) {
    // Compare complete commands literally, without applying cooking synonyms.
    const commands = record.commands.map(normalize);
    if (commands.includes(literal)) {
      matches.push({ record, score: terms.length + 2 });
      continue;
    }
    const names = [record.title, ...record.aliases].map(canonicalize);
    if (names.includes(phrase)) {
      matches.push({ record, score: terms.length + 1 });
      continue;
    }

    // Each word can earn one keyword point. Path and body only establish a match.
    const keywords = [...names, ...commands];
    const path = canonicalize(record.path);
    const text = canonicalize(record.text);
    let score = 0;
    const matched = terms.every((term) => {
      if (keywords.some((field) => field.includes(term))) {
        score++;
        return true;
      }
      return path.includes(term) || text.includes(term);
    });
    if (matched) matches.push({ record, score });
  }

  matches.sort((a, b) => b.score - a.score);
  const results = new Map<string, SearchRecord>();
  for (const { record } of matches) {
    if (!results.has(record.url)) results.set(record.url, record);
  }
  return [...results.values()];
}
