import { TrendDataPoint } from '@/types';

// Wikipedia Pageviews API - free and reliable
// Shows how often people view the Wikipedia page for a term
const PAGEVIEWS_API = 'https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article';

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

export async function fetchWikipediaPageviews(
  title: string,
  startYear: number = 2015
): Promise<PageviewsResult> {
  try {
    // Wikipedia pageviews are available from July 2015 onwards
    const startDate = `${Math.max(startYear, 2015)}0101`;
    const endDate = new Date().toISOString().slice(0, 10).replace(/-/g, '');

    // Normalize title for Wikipedia URL format
    const normalizedTitle = title
      .split(' ')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join('_');

    const url = `${PAGEVIEWS_API}/en.wikipedia/all-access/all-agents/${encodeURIComponent(
      normalizedTitle
    )}/monthly/${startDate}/${endDate}`;

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'WhenDidThisExist/1.0 (Educational Project)',
      },
    });

    if (!response.ok) {
      if (response.status === 404) {
        return {
          success: false,
          error: 'No Wikipedia page found for this term',
        };
      }
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    const items = data.items || [];

    if (items.length === 0) {
      return {
        success: false,
        error: 'No pageview data available',
      };
    }

    // Group by year and average monthly views
    const yearlyData: Map<number, number[]> = new Map();
    let totalViews = 0;
    let peakMonth = '';
    let peakViews = 0;

    for (const item of items) {
      const year = parseInt(item.timestamp.slice(0, 4));
      const views = item.views;
      totalViews += views;

      if (views > peakViews) {
        peakViews = views;
        peakMonth = item.timestamp.slice(0, 6);
      }

      if (!yearlyData.has(year)) {
        yearlyData.set(year, []);
      }
      yearlyData.get(year)!.push(views);
    }

    // Calculate yearly averages and normalize to 0-100 scale
    const yearlyAverages: { year: number; avg: number }[] = [];
    for (const [year, views] of yearlyData) {
      const avg = views.reduce((a, b) => a + b, 0) / views.length;
      yearlyAverages.push({ year, avg });
    }

    // Find max for normalization
    const maxAvg = Math.max(...yearlyAverages.map((y) => y.avg));

    // Create normalized timeseries
    const timeseries: TrendDataPoint[] = yearlyAverages
      .sort((a, b) => a.year - b.year)
      .map((y) => ({
        year: y.year,
        interest: Math.round((y.avg / maxAvg) * 100),
      }));

    // Add annotation to peak
    const peakYear = parseInt(peakMonth.slice(0, 4));
    const peakPoint = timeseries.find((t) => t.year === peakYear);
    if (peakPoint) {
      peakPoint.annotation = 'Peak Wikipedia interest';
    }

    return {
      success: true,
      data: {
        timeseries,
        totalViews,
        peakMonth: formatMonth(peakMonth),
        peakViews,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

function formatMonth(timestamp: string): string {
  const year = timestamp.slice(0, 4);
  const month = parseInt(timestamp.slice(4, 6));
  const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  return `${monthNames[month - 1]} ${year}`;
}
