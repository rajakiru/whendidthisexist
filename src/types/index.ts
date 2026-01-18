// Types for data sources and aggregated results

export interface TrendDataPoint {
  year: number;
  interest: number;
  annotation?: string;
}

export interface MeaningEvolution {
  period: string;
  meaning: string;
  source?: string;
}

export interface SourceResult {
  source: string;
  success: boolean;
  data?: unknown;
  error?: string;
}

// Wiktionary types
export interface WiktionaryDefinition {
  definition: string;
  partOfSpeech: string;
  examples?: string[];
}

export interface WiktionaryResult extends SourceResult {
  source: 'wiktionary';
  data?: {
    definitions: WiktionaryDefinition[];
    etymology?: string;
    pronunciations?: string[];
  };
}

// Free Dictionary types
export interface FreeDictionaryResult extends SourceResult {
  source: 'freedictionary';
  data?: {
    definitions: { partOfSpeech: string; definition: string }[];
    phonetic?: string;
    origin?: string;
  };
}

// Urban Dictionary types
export interface UrbanDictionaryResult extends SourceResult {
  source: 'urbandictionary';
  data?: {
    definitions: {
      definition: string;
      example: string;
      author: string;
      writtenOn: string;
      thumbsUp: number;
      thumbsDown: number;
    }[];
    earliestDate?: string;
  };
}

// Google Ngram types
export interface NgramResult extends SourceResult {
  source: 'ngram';
  data?: {
    timeseries: TrendDataPoint[];
    firstAppearance?: number;
    peakYear?: number;
  };
}

// Wikipedia types
export interface WikipediaResult extends SourceResult {
  source: 'wikipedia';
  data?: {
    extract?: string;
    pageId?: number;
    title?: string;
    description?: string;
    inceptionDate?: string;
  };
}

// Wikidata types
export interface WikidataResult extends SourceResult {
  source: 'wikidata';
  data?: {
    entityId?: string;
    description?: string;
    inceptionDate?: string;
    namedAfter?: string;
    country?: string;
  };
}

// Wikipedia Pageviews types
export interface PageviewsResult {
  success: boolean;
  data?: {
    timeseries: TrendDataPoint[];
    totalViews: number;
    peakMonth?: string;
    peakViews?: number;
  };
  error?: string;
}

// Aggregated result for the frontend
export interface AggregatedResult {
  term: string;
  firstRecorded: string;
  originalMeaning: string;
  etymology?: string;
  meaningEvolution: MeaningEvolution[];
  modernResurgence?: string;
  resurgenceContext?: string;
  whyFeelsNew?: string;
  trendData: TrendDataPoint[];
  searchTrendsData?: TrendDataPoint[];
  searchTrendsSource?: string;
  dataSource: string;
  sources: {
    wiktionary?: WiktionaryResult;
    freedictionary?: FreeDictionaryResult;
    urbandictionary?: UrbanDictionaryResult;
    ngram?: NgramResult;
    wikipedia?: WikipediaResult;
    wikidata?: WikidataResult;
    pageviews?: PageviewsResult;
  };
}

// API response wrapper
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
