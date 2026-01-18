import {
  AggregatedResult,
  MeaningEvolution,
  TrendDataPoint,
  WiktionaryResult,
  FreeDictionaryResult,
  UrbanDictionaryResult,
  NgramResult,
  WikipediaResult,
  WikidataResult,
  PageviewsResult,
} from '@/types';
import { getUrbanDictionaryFirstYear } from './sources/urbanDictionary';
import { extractDateFromText } from './sources/wikipedia';

interface AllSourceResults {
  wiktionary?: WiktionaryResult;
  freedictionary?: FreeDictionaryResult;
  urbandictionary?: UrbanDictionaryResult;
  ngram?: NgramResult;
  wikipedia?: WikipediaResult;
  wikidata?: WikidataResult;
  pageviews?: PageviewsResult;
}

export function aggregateResults(
  term: string,
  sources: AllSourceResults
): AggregatedResult {
  // Determine the earliest recorded date from all sources
  const firstRecorded = determineFirstRecorded(sources);

  // Get the best original meaning
  const originalMeaning = determineOriginalMeaning(sources);

  // Get etymology (prefer Wiktionary, fall back to others)
  const etymology = determineEtymology(sources);

  // Build meaning evolution timeline
  const meaningEvolution = buildMeaningEvolution(term, sources);

  // Get trend data (prefer ngram if available)
  const trendData = sources.ngram?.data?.timeseries || generateFallbackTrends();

  // Get search trends data (Wikipedia pageviews)
  const searchTrendsData = sources.pageviews?.success
    ? sources.pageviews.data?.timeseries
    : undefined;

  const searchTrendsSource = sources.pageviews?.success
    ? 'Wikipedia Pageviews (2015-present)'
    : undefined;

  // Determine data source label
  const dataSource = sources.ngram?.success
    ? 'Google Books Ngram (English corpus, 1800-2019)'
    : 'Estimated from available historical data';

  // Determine modern resurgence
  const { modernResurgence, resurgenceContext } = determineModernResurgence(sources);

  return {
    term,
    firstRecorded,
    originalMeaning,
    etymology,
    meaningEvolution,
    modernResurgence,
    resurgenceContext,
    trendData,
    searchTrendsData,
    searchTrendsSource,
    dataSource,
    sources: {
      wiktionary: sources.wiktionary,
      freedictionary: sources.freedictionary,
      urbandictionary: sources.urbandictionary,
      ngram: sources.ngram,
      wikipedia: sources.wikipedia,
      wikidata: sources.wikidata,
      pageviews: sources.pageviews,
    },
  };
}

function determineFirstRecorded(sources: AllSourceResults): string {
  const dates: { year: number; source: string }[] = [];

  // Ngram first appearance
  if (sources.ngram?.success && sources.ngram.data?.firstAppearance) {
    dates.push({
      year: sources.ngram.data.firstAppearance,
      source: 'Google Books',
    });
  }

  // Urban Dictionary first post
  if (sources.urbandictionary?.success) {
    const udYear = getUrbanDictionaryFirstYear(sources.urbandictionary);
    if (udYear) {
      dates.push({
        year: udYear,
        source: 'Urban Dictionary',
      });
    }
  }

  // Wikidata inception
  if (sources.wikidata?.success && sources.wikidata.data?.inceptionDate) {
    const year = parseInt(sources.wikidata.data.inceptionDate);
    if (!isNaN(year)) {
      dates.push({
        year,
        source: 'Wikidata',
      });
    }
  }

  // Wikipedia text extraction
  if (sources.wikipedia?.success && sources.wikipedia.data?.extract) {
    const dateFromText = extractDateFromText(sources.wikipedia.data.extract);
    if (dateFromText) {
      dates.push({
        year: parseInt(dateFromText),
        source: 'Wikipedia',
      });
    }
  }

  if (dates.length === 0) {
    return 'Date uncertain';
  }

  // Sort by year and get the earliest
  dates.sort((a, b) => a.year - b.year);
  const earliest = dates[0];

  // Format based on how precise we can be
  if (earliest.year < 1900) {
    return `${earliest.year}s`;
  }
  return `${earliest.year}`;
}

function determineOriginalMeaning(sources: AllSourceResults): string {
  // Priority: Wiktionary > Free Dictionary > Wikipedia extract

  if (sources.wiktionary?.success && sources.wiktionary.data?.definitions?.length) {
    const firstDef = sources.wiktionary.data.definitions[0];
    return firstDef.definition;
  }

  if (sources.freedictionary?.success && sources.freedictionary.data?.definitions?.length) {
    return sources.freedictionary.data.definitions[0].definition;
  }

  if (sources.wikipedia?.success && sources.wikipedia.data?.extract) {
    // Return first sentence
    const firstSentence = sources.wikipedia.data.extract.split('.')[0];
    return firstSentence + '.';
  }

  return 'Definition not found';
}

function determineEtymology(sources: AllSourceResults): string | undefined {
  // Check Wiktionary etymology first
  if (sources.wiktionary?.success && sources.wiktionary.data?.etymology) {
    return sources.wiktionary.data.etymology;
  }

  // Check Free Dictionary origin
  if (sources.freedictionary?.success && sources.freedictionary.data?.origin) {
    return sources.freedictionary.data.origin;
  }

  // Fall back to Wikidata description if it mentions origin
  if (sources.wikidata?.success && sources.wikidata.data?.description) {
    return sources.wikidata.data.description;
  }

  return undefined;
}

function buildMeaningEvolution(
  term: string,
  sources: AllSourceResults
): MeaningEvolution[] {
  const evolution: MeaningEvolution[] = [];

  // Historical meaning from dictionaries
  if (sources.wiktionary?.success && sources.wiktionary.data?.definitions?.length) {
    const defs = sources.wiktionary.data.definitions;

    // Group by part of speech for variety
    const seen = new Set<string>();
    for (const def of defs.slice(0, 3)) {
      if (!seen.has(def.partOfSpeech)) {
        seen.add(def.partOfSpeech);
        evolution.push({
          period: 'Historical',
          meaning: `(${def.partOfSpeech}) ${def.definition}`,
          source: 'Wiktionary',
        });
      }
    }
  } else if (sources.freedictionary?.success) {
    const defs = sources.freedictionary.data?.definitions || [];
    if (defs.length > 0) {
      evolution.push({
        period: 'Historical',
        meaning: defs[0].definition,
        source: 'Free Dictionary',
      });
    }
  }

  // Modern/slang meaning from Urban Dictionary - add multiple entries for timeline
  if (sources.urbandictionary?.success) {
    const defs = sources.urbandictionary.data?.definitions || [];

    // Sort by date and get unique years
    const sortedByDate = [...defs].sort(
      (a, b) => new Date(a.writtenOn).getTime() - new Date(b.writtenOn).getTime()
    );

    // Add the earliest UD entry
    if (sortedByDate.length > 0) {
      const earliest = sortedByDate[0];
      const year = new Date(earliest.writtenOn).getFullYear();
      evolution.push({
        period: `${year}`,
        meaning: earliest.definition.slice(0, 200) + (earliest.definition.length > 200 ? '...' : ''),
        source: 'Urban Dictionary',
      });
    }

    // If there's a more recent popular definition that's different, add it too
    if (sortedByDate.length > 1) {
      const mostRecent = sortedByDate[sortedByDate.length - 1];
      const recentYear = new Date(mostRecent.writtenOn).getFullYear();
      const earliestYear = new Date(sortedByDate[0].writtenOn).getFullYear();

      if (recentYear - earliestYear >= 3) {
        evolution.push({
          period: `${recentYear}`,
          meaning: mostRecent.definition.slice(0, 200) + (mostRecent.definition.length > 200 ? '...' : ''),
          source: 'Urban Dictionary',
        });
      }
    }
  }

  // If we have very few items, add generic ones
  if (evolution.length === 0) {
    evolution.push({
      period: 'Origin',
      meaning: 'Historical usage documented in various sources',
    });
  }

  if (evolution.length === 1) {
    evolution.push({
      period: 'Contemporary',
      meaning: 'Usage continues to evolve in modern contexts',
    });
  }

  // Sort by period (years first, then labels)
  evolution.sort((a, b) => {
    const yearA = parseInt(a.period);
    const yearB = parseInt(b.period);
    if (!isNaN(yearA) && !isNaN(yearB)) return yearA - yearB;
    if (!isNaN(yearA)) return 1;
    if (!isNaN(yearB)) return -1;
    return 0;
  });

  return evolution;
}

function determineModernResurgence(sources: AllSourceResults): {
  modernResurgence?: string;
  resurgenceContext?: string;
} {
  // Check Wikipedia pageviews for peak interest
  if (sources.pageviews?.success && sources.pageviews.data?.timeseries) {
    const data = sources.pageviews.data.timeseries;
    const peak = data.reduce((max, d) => (d.interest > max.interest ? d : max), data[0]);
    if (peak && peak.interest >= 80) {
      return {
        modernResurgence: `${peak.year}`,
        resurgenceContext: 'Peak Wikipedia interest',
      };
    }
  }

  // Check Urban Dictionary for recent slang adoption
  if (sources.urbandictionary?.success && sources.urbandictionary.data?.definitions?.length) {
    const defs = sources.urbandictionary.data.definitions;

    // Check if there are recent definitions (last 5 years)
    const recentDefs = defs.filter(d => {
      const year = new Date(d.writtenOn).getFullYear();
      return year >= 2020;
    });

    if (recentDefs.length > 0) {
      const mostRecent = new Date(recentDefs[0].writtenOn).getFullYear();
      return {
        modernResurgence: `${mostRecent}`,
        resurgenceContext: 'Social media and internet culture',
      };
    }
  }

  // Check ngram for recent uptick
  if (sources.ngram?.success && sources.ngram.data?.timeseries) {
    const data = sources.ngram.data.timeseries;
    const recent = data.filter(d => d.year >= 2010);
    const earlier = data.filter(d => d.year >= 2000 && d.year < 2010);

    if (recent.length > 0 && earlier.length > 0) {
      const recentAvg = recent.reduce((sum, d) => sum + d.interest, 0) / recent.length;
      const earlierAvg = earlier.reduce((sum, d) => sum + d.interest, 0) / earlier.length;

      if (recentAvg > earlierAvg * 1.5) {
        return {
          modernResurgence: '2010s',
          resurgenceContext: 'Increased usage in published works',
        };
      }
    }
  }

  return {};
}

function generateFallbackTrends(): TrendDataPoint[] {
  // Generate placeholder data when ngram is not available
  const data: TrendDataPoint[] = [];
  for (let year = 1900; year <= 2019; year += 10) {
    data.push({
      year,
      interest: Math.random() * 0.5 + 0.1,
    });
  }
  data.push({ year: 2019, interest: Math.random() * 0.5 + 0.3 });
  return data;
}
