import { FreeDictionaryResult } from '@/types';

const FREE_DICTIONARY_API = 'https://api.dictionaryapi.dev/api/v2/entries/en';

interface FreeDictionaryMeaning {
  partOfSpeech: string;
  definitions: { definition: string; example?: string }[];
}

interface FreeDictionaryEntry {
  word: string;
  phonetic?: string;
  phonetics?: { text?: string; audio?: string }[];
  origin?: string;
  meanings: FreeDictionaryMeaning[];
}

export async function fetchFreeDictionary(term: string): Promise<FreeDictionaryResult> {
  try {
    const response = await fetch(
      `${FREE_DICTIONARY_API}/${encodeURIComponent(term.toLowerCase())}`
    );

    if (!response.ok) {
      if (response.status === 404) {
        return {
          source: 'freedictionary',
          success: false,
          error: `Term "${term}" not found in Free Dictionary`,
        };
      }
      throw new Error(`HTTP ${response.status}`);
    }

    const data: FreeDictionaryEntry[] = await response.json();

    if (!data || data.length === 0) {
      return {
        source: 'freedictionary',
        success: false,
        error: 'No definitions found',
      };
    }

    const entry = data[0];
    const definitions: { partOfSpeech: string; definition: string }[] = [];

    for (const meaning of entry.meanings) {
      for (const def of meaning.definitions) {
        definitions.push({
          partOfSpeech: meaning.partOfSpeech,
          definition: def.definition,
        });
      }
    }

    // Get the best phonetic
    const phonetic = entry.phonetic ||
      entry.phonetics?.find(p => p.text)?.text;

    return {
      source: 'freedictionary',
      success: true,
      data: {
        definitions,
        phonetic: phonetic || undefined,
        origin: entry.origin,
      },
    };
  } catch (error) {
    return {
      source: 'freedictionary',
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
