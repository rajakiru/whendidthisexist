import { WikipediaResult, WikidataResult } from '@/types';

// Wikipedia API - CORS-friendly with origin=*
const WIKIPEDIA_API = 'https://en.wikipedia.org/w/api.php';

interface WikipediaSearchResult {
  pageid: number;
  title: string;
  snippet: string;
}

interface WikipediaPageResult {
  pageid: number;
  title: string;
  extract: string;
  description?: string;
  pageprops?: {
    wikibase_item?: string;
  };
}

export async function fetchWikipedia(term: string): Promise<WikipediaResult> {
  try {
    // First, search for the term
    const searchParams = new URLSearchParams({
      action: 'query',
      format: 'json',
      list: 'search',
      srsearch: term,
      srlimit: '1',
      origin: '*',
    });

    const searchResponse = await fetch(`${WIKIPEDIA_API}?${searchParams}`);
    if (!searchResponse.ok) {
      throw new Error(`HTTP ${searchResponse.status}`);
    }

    const searchData = await searchResponse.json();
    const searchResults: WikipediaSearchResult[] = searchData?.query?.search || [];

    if (searchResults.length === 0) {
      return {
        source: 'wikipedia',
        success: false,
        error: `No Wikipedia article found for "${term}"`,
      };
    }

    const pageTitle = searchResults[0].title;

    // Get page extract and info
    const pageParams = new URLSearchParams({
      action: 'query',
      format: 'json',
      titles: pageTitle,
      prop: 'extracts|pageprops|description',
      exintro: '1',
      explaintext: '1',
      exsentences: '5',
      origin: '*',
    });

    const pageResponse = await fetch(`${WIKIPEDIA_API}?${pageParams}`);
    if (!pageResponse.ok) {
      throw new Error(`HTTP ${pageResponse.status}`);
    }

    const pageData = await pageResponse.json();
    const pages = pageData?.query?.pages || {};
    const page: WikipediaPageResult = Object.values(pages)[0] as WikipediaPageResult;

    if (!page || page.pageid === undefined) {
      return {
        source: 'wikipedia',
        success: false,
        error: 'Could not fetch Wikipedia page',
      };
    }

    return {
      source: 'wikipedia',
      success: true,
      data: {
        pageId: page.pageid,
        title: page.title,
        extract: page.extract,
        description: page.description,
      },
    };
  } catch (error) {
    return {
      source: 'wikipedia',
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// Wikidata API for structured data like inception dates
const WIKIDATA_API = 'https://www.wikidata.org/w/api.php';
const WIKIDATA_SPARQL = 'https://query.wikidata.org/sparql';

export async function fetchWikidata(term: string): Promise<WikidataResult> {
  try {
    // Search for the entity
    const searchParams = new URLSearchParams({
      action: 'wbsearchentities',
      format: 'json',
      language: 'en',
      search: term,
      limit: '1',
      origin: '*',
    });

    const searchResponse = await fetch(`${WIKIDATA_API}?${searchParams}`);
    if (!searchResponse.ok) {
      throw new Error(`HTTP ${searchResponse.status}`);
    }

    const searchData = await searchResponse.json();
    const results = searchData?.search || [];

    if (results.length === 0) {
      return {
        source: 'wikidata',
        success: false,
        error: `No Wikidata entity found for "${term}"`,
      };
    }

    const entityId = results[0].id;
    const description = results[0].description;

    // Get entity details including inception date (P571)
    const entityParams = new URLSearchParams({
      action: 'wbgetentities',
      format: 'json',
      ids: entityId,
      props: 'claims|labels|descriptions',
      languages: 'en',
      origin: '*',
    });

    const entityResponse = await fetch(`${WIKIDATA_API}?${entityParams}`);
    if (!entityResponse.ok) {
      throw new Error(`HTTP ${entityResponse.status}`);
    }

    const entityData = await entityResponse.json();
    const entity = entityData?.entities?.[entityId];

    if (!entity) {
      return {
        source: 'wikidata',
        success: true,
        data: {
          entityId,
          description,
        },
      };
    }

    // Extract inception date (P571)
    let inceptionDate: string | undefined;
    const inceptionClaim = entity.claims?.P571?.[0];
    if (inceptionClaim?.mainsnak?.datavalue?.value?.time) {
      const timeValue = inceptionClaim.mainsnak.datavalue.value.time;
      // Wikidata time format: +1995-00-00T00:00:00Z
      const match = timeValue.match(/^[+-]?(\d{4})/);
      if (match) {
        inceptionDate = match[1];
      }
    }

    // Extract "named after" (P138)
    let namedAfter: string | undefined;
    const namedAfterClaim = entity.claims?.P138?.[0];
    if (namedAfterClaim?.mainsnak?.datavalue?.value?.id) {
      // Would need another API call to get the label, skip for simplicity
      namedAfter = namedAfterClaim.mainsnak.datavalue.value.id;
    }

    // Extract country of origin (P495)
    let country: string | undefined;
    const countryClaim = entity.claims?.P495?.[0];
    if (countryClaim?.mainsnak?.datavalue?.value?.id) {
      country = countryClaim.mainsnak.datavalue.value.id;
    }

    return {
      source: 'wikidata',
      success: true,
      data: {
        entityId,
        description,
        inceptionDate,
        namedAfter,
        country,
      },
    };
  } catch (error) {
    return {
      source: 'wikidata',
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// Try to extract a date from Wikipedia text
export function extractDateFromText(text: string): string | null {
  // Look for patterns like "invented in 1995", "founded in 1876", etc.
  const patterns = [
    /(?:invented|created|founded|established|introduced|launched|released|started|began|originated)\s+(?:in\s+)?(\d{4})/i,
    /(?:since|from)\s+(\d{4})/i,
    /(\d{4})\s*[-–]\s*(?:present|now)/i,
    /\b(\d{4})\b.*?(?:first|originally|initially)/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const year = parseInt(match[1]);
      if (year >= 1000 && year <= new Date().getFullYear()) {
        return match[1];
      }
    }
  }

  return null;
}
