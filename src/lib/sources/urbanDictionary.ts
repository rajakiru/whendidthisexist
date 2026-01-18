import { UrbanDictionaryResult } from '@/types';

// Urban Dictionary API - needs server-side call due to CORS
const URBAN_DICTIONARY_API = 'https://api.urbandictionary.com/v0/define';

interface UrbanDictionaryEntry {
  definition: string;
  permalink: string;
  thumbs_up: number;
  thumbs_down: number;
  author: string;
  word: string;
  written_on: string;
  example: string;
}

interface UrbanDictionaryResponse {
  list: UrbanDictionaryEntry[];
}

export async function fetchUrbanDictionary(term: string): Promise<UrbanDictionaryResult> {
  try {
    const params = new URLSearchParams({
      term: term.toLowerCase(),
    });

    const response = await fetch(`${URBAN_DICTIONARY_API}?${params}`);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data: UrbanDictionaryResponse = await response.json();

    if (!data.list || data.list.length === 0) {
      return {
        source: 'urbandictionary',
        success: false,
        error: `No Urban Dictionary definitions found for "${term}"`,
      };
    }

    // Sort by thumbs up - thumbs down to get most popular definitions
    const sortedEntries = [...data.list].sort(
      (a, b) => (b.thumbs_up - b.thumbs_down) - (a.thumbs_up - a.thumbs_down)
    );

    // Find the earliest definition date
    const dates = data.list.map(e => new Date(e.written_on));
    const earliestDate = new Date(Math.min(...dates.map(d => d.getTime())));

    const definitions = sortedEntries.slice(0, 5).map(entry => ({
      definition: cleanUrbanDictionaryText(entry.definition),
      example: cleanUrbanDictionaryText(entry.example),
      author: entry.author,
      writtenOn: entry.written_on,
      thumbsUp: entry.thumbs_up,
      thumbsDown: entry.thumbs_down,
    }));

    return {
      source: 'urbandictionary',
      success: true,
      data: {
        definitions,
        earliestDate: earliestDate.toISOString().split('T')[0],
      },
    };
  } catch (error) {
    return {
      source: 'urbandictionary',
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// Clean Urban Dictionary text (they use [brackets] for links)
function cleanUrbanDictionaryText(text: string): string {
  return text
    .replace(/\[([^\]]+)\]/g, '$1')
    .replace(/\r\n/g, '\n')
    .trim();
}

// Get the year the term first appeared on Urban Dictionary
export function getUrbanDictionaryFirstYear(result: UrbanDictionaryResult): number | null {
  if (!result.success || !result.data?.earliestDate) {
    return null;
  }
  return new Date(result.data.earliestDate).getFullYear();
}
