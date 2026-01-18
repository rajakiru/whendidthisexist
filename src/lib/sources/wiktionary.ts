import { WiktionaryResult, WiktionaryDefinition } from '@/types';

const WIKTIONARY_API = 'https://en.wiktionary.org/api/rest_v1/page/definition';

interface WiktionaryApiDefinition {
  definition: string;
  examples?: { text: string }[];
}

interface WiktionaryApiEntry {
  partOfSpeech: string;
  definitions: WiktionaryApiDefinition[];
}

interface WiktionaryApiResponse {
  en?: WiktionaryApiEntry[];
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .trim();
}

export async function fetchWiktionary(term: string): Promise<WiktionaryResult> {
  try {
    const response = await fetch(
      `${WIKTIONARY_API}/${encodeURIComponent(term.toLowerCase())}`,
      {
        headers: {
          'Accept': 'application/json',
        },
      }
    );

    if (!response.ok) {
      if (response.status === 404) {
        return {
          source: 'wiktionary',
          success: false,
          error: `Term "${term}" not found in Wiktionary`,
        };
      }
      throw new Error(`HTTP ${response.status}`);
    }

    const data: WiktionaryApiResponse = await response.json();

    if (!data.en || data.en.length === 0) {
      return {
        source: 'wiktionary',
        success: false,
        error: 'No English definitions found',
      };
    }

    const definitions: WiktionaryDefinition[] = [];

    for (const entry of data.en) {
      for (const def of entry.definitions) {
        definitions.push({
          partOfSpeech: entry.partOfSpeech,
          definition: stripHtml(def.definition),
          examples: def.examples?.map(e => stripHtml(e.text)),
        });
      }
    }

    return {
      source: 'wiktionary',
      success: true,
      data: {
        definitions,
      },
    };
  } catch (error) {
    return {
      source: 'wiktionary',
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// Separate call to get etymology (uses different API endpoint)
export async function fetchWiktionaryEtymology(term: string): Promise<string | null> {
  try {
    // Use the parse API to get the full page content including etymology
    const response = await fetch(
      `https://en.wiktionary.org/w/api.php?action=parse&format=json&page=${encodeURIComponent(term)}&prop=wikitext&origin=*`
    );

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const wikitext = data?.parse?.wikitext?.['*'];

    if (!wikitext) {
      return null;
    }

    // Extract etymology section
    const etymologyMatch = wikitext.match(/===Etymology(?:\s*\d*)?===\s*([\s\S]*?)(?====|$)/i);

    if (!etymologyMatch) {
      return null;
    }

    let etymology = etymologyMatch[1]
      // Remove wiki markup
      .replace(/\{\{[^}]+\}\}/g, '')
      .replace(/\[\[([^\]|]+\|)?([^\]]+)\]\]/g, '$2')
      .replace(/'''?/g, '')
      .replace(/<ref[^>]*>.*?<\/ref>/g, '')
      .replace(/<[^>]+>/g, '')
      .trim();

    // Clean up multiple spaces and newlines
    etymology = etymology.replace(/\s+/g, ' ').trim();

    return etymology || null;
  } catch {
    return null;
  }
}
