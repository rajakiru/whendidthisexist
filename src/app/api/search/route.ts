import { NextRequest, NextResponse } from 'next/server';
import { fetchWiktionary, fetchWiktionaryEtymology } from '@/lib/sources/wiktionary';
import { fetchFreeDictionary } from '@/lib/sources/freeDictionary';
import { fetchNgram, addNgramAnnotations } from '@/lib/sources/ngram';
import { fetchUrbanDictionary } from '@/lib/sources/urbanDictionary';
import { fetchWikipedia, fetchWikidata } from '@/lib/sources/wikipedia';
import { fetchWikipediaPageviews } from '@/lib/sources/wikipediaPageviews';
import { aggregateResults } from '@/lib/aggregator';
import { generateAISummary, generateRuleBasedSummary } from '@/lib/aiSummary';
import { AggregatedResult } from '@/types';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const term = searchParams.get('term');
  const aiProvider = searchParams.get('ai') || 'none';

  if (!term) {
    return NextResponse.json(
      { success: false, error: 'Missing term parameter' },
      { status: 400 }
    );
  }

  try {
    // Fetch all sources in parallel for speed
    const [
      wiktionaryResult,
      freeDictionaryResult,
      ngramResult,
      urbanDictionaryResult,
      wikipediaResult,
      wikidataResult,
      pageviewsResult,
    ] = await Promise.all([
      fetchWiktionary(term),
      fetchFreeDictionary(term),
      fetchNgram(term),
      fetchUrbanDictionary(term),
      fetchWikipedia(term),
      fetchWikidata(term),
      fetchWikipediaPageviews(term),
    ]);

    // Also fetch etymology separately (different endpoint)
    const etymology = await fetchWiktionaryEtymology(term);

    // Add etymology to wiktionary result if found
    if (etymology && wiktionaryResult.success && wiktionaryResult.data) {
      wiktionaryResult.data.etymology = etymology;
    }

    // Add annotations to ngram data
    if (ngramResult.success && ngramResult.data?.timeseries) {
      ngramResult.data.timeseries = addNgramAnnotations(
        ngramResult.data.timeseries,
        term
      );
    }

    // Aggregate all results
    const aggregated = aggregateResults(term, {
      wiktionary: wiktionaryResult,
      freedictionary: freeDictionaryResult,
      ngram: ngramResult,
      urbandictionary: urbanDictionaryResult,
      wikipedia: wikipediaResult,
      wikidata: wikidataResult,
      pageviews: pageviewsResult,
    });

    // Generate "why this feels new" summary
    let whyFeelsNew: string;

    if (aiProvider !== 'none') {
      // Get API key from environment
      const apiKey = aiProvider === 'openai'
        ? process.env.OPENAI_API_KEY
        : process.env.ANTHROPIC_API_KEY;

      whyFeelsNew = await generateAISummary(aggregated, {
        provider: aiProvider as 'openai' | 'anthropic',
        apiKey,
      });
    } else {
      whyFeelsNew = generateRuleBasedSummary(aggregated);
    }

    const result: AggregatedResult = {
      ...aggregated,
      whyFeelsNew,
    };

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Search error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
