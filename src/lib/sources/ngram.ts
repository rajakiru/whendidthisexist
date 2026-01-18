import { NgramResult, TrendDataPoint } from '@/types';

// Google Ngram unofficial JSON endpoint
// This needs to be called server-side due to CORS
const NGRAM_API = 'https://books.google.com/ngrams/json';

interface NgramApiResponse {
  ngram: string;
  parent: string;
  type: string;
  timeseries: number[];
}

export async function fetchNgram(
  term: string,
  yearStart: number = 1800,
  yearEnd: number = 2019,
  corpus: string = 'en-2019',
  smoothing: number = 3
): Promise<NgramResult> {
  try {
    const params = new URLSearchParams({
      content: term.toLowerCase(),
      year_start: yearStart.toString(),
      year_end: yearEnd.toString(),
      corpus: corpus,
      smoothing: smoothing.toString(),
    });

    const response = await fetch(`${NGRAM_API}?${params}`);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data: NgramApiResponse[] = await response.json();

    if (!data || data.length === 0) {
      return {
        source: 'ngram',
        success: false,
        error: `No ngram data found for "${term}"`,
      };
    }

    // Get the first result (exact match)
    const result = data[0];

    // Convert timeseries to our format with years
    const timeseries: TrendDataPoint[] = [];
    let firstAppearance: number | undefined;
    let peakYear: number | undefined;
    let peakValue = 0;

    for (let i = 0; i < result.timeseries.length; i++) {
      const year = yearStart + i;
      const value = result.timeseries[i];

      // Normalize to a more readable scale (multiply by million)
      const interest = Math.round(value * 1000000 * 100) / 100;

      timeseries.push({
        year,
        interest,
      });

      // Track first appearance (non-zero)
      if (value > 0.0000001 && !firstAppearance) {
        firstAppearance = year;
      }

      // Track peak
      if (value > peakValue) {
        peakValue = value;
        peakYear = year;
      }
    }

    // Sample to reduce data points (every 10 years + last few years)
    const sampledTimeseries: TrendDataPoint[] = [];
    for (let i = 0; i < timeseries.length; i++) {
      const year = timeseries[i].year;
      // Include every 10 years, or if it's in the last 20 years
      if (year % 10 === 0 || year >= yearEnd - 20) {
        sampledTimeseries.push(timeseries[i]);
      }
    }

    return {
      source: 'ngram',
      success: true,
      data: {
        timeseries: sampledTimeseries,
        firstAppearance,
        peakYear,
      },
    };
  } catch (error) {
    return {
      source: 'ngram',
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// Add historical annotations to ngram data based on known events
export function addNgramAnnotations(
  timeseries: TrendDataPoint[],
  term: string
): TrendDataPoint[] {
  // This could be expanded with more sophisticated analysis
  // For now, we'll add basic annotations for significant changes

  const annotated = [...timeseries];

  // Find the first significant appearance
  const firstSignificant = annotated.find(d => d.interest > 0.1);
  if (firstSignificant) {
    firstSignificant.annotation = 'First significant appearance in books';
  }

  // Find peak
  const peak = annotated.reduce((max, d) => d.interest > max.interest ? d : max, annotated[0]);
  if (peak && peak.interest > 0) {
    peak.annotation = peak.annotation
      ? peak.annotation + '; Peak usage'
      : 'Peak usage in published works';
  }

  return annotated;
}
