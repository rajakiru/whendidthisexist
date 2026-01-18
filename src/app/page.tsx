'use client';

import { useState } from 'react';
import {
  Search,
  Calendar,
  Clock,
  Sparkles,
  BookOpen,
  TrendingUp,
  MessageSquare,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Info,
  Eye,
} from 'lucide-react';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from 'recharts';
import { AggregatedResult, TrendDataPoint } from '@/types';

// Hover Card Component
function HoverCard({
  children,
  content,
}: {
  children: React.ReactNode;
  content: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      {children}
      {isOpen && (
        <div className="absolute z-50 w-72 p-4 bg-white border border-gray-200 rounded-lg shadow-xl -top-2 left-full ml-2">
          <div className="absolute w-2 h-2 bg-white border-l border-t border-gray-200 -left-1 top-4 rotate-[-45deg]" />
          {content}
        </div>
      )}
    </div>
  );
}

// Collapsible Section Component
function CollapsibleSection({
  title,
  icon: Icon,
  defaultOpen = false,
  children,
  badge,
}: {
  title: string;
  icon: React.ElementType;
  defaultOpen?: boolean;
  children: React.ReactNode;
  badge?: string;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden bg-white">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-6 py-4 flex items-center justify-between bg-white hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <Icon className="w-5 h-5 text-gray-600" />
          <span className="text-lg text-gray-900">{title}</span>
          {badge && (
            <span className="px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full">
              {badge}
            </span>
          )}
        </div>
        {isOpen ? (
          <ChevronUp className="w-5 h-5 text-gray-400" />
        ) : (
          <ChevronDown className="w-5 h-5 text-gray-400" />
        )}
      </button>
      {isOpen && <div className="px-6 py-4 border-t border-gray-100">{children}</div>}
    </div>
  );
}

export default function Home() {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<AggregatedResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const exampleSearches = ['yap', 'rizz', 'slay', 'ghost', 'spam', 'cap'];

  const handleSearch = async (term?: string) => {
    const searchWord = term || searchTerm;
    if (!searchWord.trim()) return;

    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const response = await fetch(
        `/api/search?term=${encodeURIComponent(searchWord)}`
      );

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Search failed');
      }

      setResults(data.data);
    } catch (err) {
      setError(
        `Could not find historical data for "${searchWord}". Try another term or check spelling.`
      );
    } finally {
      setLoading(false);
    }
  };

  const handleExampleClick = (example: string) => {
    setSearchTerm(example);
    handleSearch(example);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  // Custom tooltip for Ngram chart
  const NgramTooltip = ({
    active,
    payload,
  }: {
    active?: boolean;
    payload?: { payload: TrendDataPoint }[];
  }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-lg text-sm">
          <div className="font-medium text-gray-900 mb-1">{data.year}</div>
          <div className="text-gray-600 mb-1">
            Frequency: {data.interest.toFixed(2)} per million
          </div>
          {data.annotation && (
            <div className="text-xs text-blue-600 border-t border-gray-100 pt-2 mt-2">
              {data.annotation}
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  // Custom tooltip for search trends chart
  const SearchTrendsTooltip = ({
    active,
    payload,
  }: {
    active?: boolean;
    payload?: { payload: TrendDataPoint }[];
  }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-lg text-sm">
          <div className="font-medium text-gray-900 mb-1">{data.year}</div>
          <div className="text-gray-600 mb-1">Interest: {data.interest}/100</div>
          {data.annotation && (
            <div className="text-xs text-blue-600 border-t border-gray-100 pt-2 mt-2">
              {data.annotation}
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  // Get list of successful sources
  const getSuccessfulSources = (): string[] => {
    if (!results?.sources) return [];
    const sources: string[] = [];
    if (results.sources.wiktionary?.success) sources.push('Wiktionary');
    if (results.sources.freedictionary?.success) sources.push('Free Dictionary');
    if (results.sources.ngram?.success) sources.push('Google Books Ngram');
    if (results.sources.urbandictionary?.success) sources.push('Urban Dictionary');
    if (results.sources.wikipedia?.success) sources.push('Wikipedia');
    if (results.sources.wikidata?.success) sources.push('Wikidata');
    if (results.sources.pageviews?.success) sources.push('Wikipedia Pageviews');
    return sources;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 py-6 px-4 sticky top-0 z-40">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <h1
            className="text-2xl font-medium text-gray-900 cursor-pointer hover:text-gray-600 transition-colors"
            onClick={() => {
              setResults(null);
              setSearchTerm('');
              setError(null);
            }}
          >
            When Did This Exist?
          </h1>
          {results && (
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="Search another..."
                className="w-56 px-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900"
              />
              <button
                onClick={() => handleSearch()}
                className="absolute right-3 top-1/2 transform -translate-y-1/2"
              >
                <Search className="w-4 h-4 text-gray-400 hover:text-gray-600" />
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-12">
        {/* Search Section */}
        {!results && !loading && !error && (
          <div className="text-center mb-16">
            <h2 className="text-5xl font-medium text-gray-900 mb-4">
              Most things aren&apos;t new.
            </h2>
            <p className="text-xl text-gray-600 mb-12">
              Search for a word, phrase, or concept to discover its true history
            </p>

            <div className="max-w-2xl mx-auto mb-8">
              <div className="relative">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyDown={handleKeyPress}
                  placeholder="Enter a word or phrase..."
                  className="w-full px-6 py-4 text-lg border-2 border-gray-300 rounded-xl focus:outline-none focus:border-gray-900 focus:ring-2 focus:ring-gray-900/10 transition-all bg-white"
                />
                <button
                  onClick={() => handleSearch()}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <Search className="w-6 h-6 text-gray-600" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <span className="text-sm text-gray-500 py-2">Try:</span>
              {exampleSearches.map((example) => (
                <button
                  key={example}
                  onClick={() => handleExampleClick(example)}
                  className="px-4 py-2 text-sm border border-gray-300 rounded-full hover:border-gray-900 hover:bg-white hover:shadow-sm transition-all"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="text-center py-20">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
            <p className="mt-4 text-gray-600">Searching historical records...</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2 max-w-md mx-auto">
              {['Wiktionary', 'Google Books', 'Urban Dictionary', 'Wikipedia'].map(
                (source, i) => (
                  <span
                    key={source}
                    className="px-3 py-1 text-xs bg-gray-100 text-gray-500 rounded-full animate-pulse"
                    style={{ animationDelay: `${i * 100}ms` }}
                  >
                    {source}
                  </span>
                )
              )}
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="text-center py-20">
            <div className="max-w-md mx-auto bg-white border border-gray-200 rounded-xl p-8 shadow-sm">
              <p className="text-gray-900 mb-4">{error}</p>
              <button
                onClick={() => {
                  setError(null);
                  setSearchTerm('');
                }}
                className="px-6 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors"
              >
                Try Another Search
              </button>
            </div>
          </div>
        )}

        {/* Results Section */}
        {results && !loading && (
          <div className="space-y-6">
            {/* Back to Search */}
            <button
              onClick={() => {
                setResults(null);
                setSearchTerm('');
                setError(null);
              }}
              className="text-gray-600 hover:text-gray-900 flex items-center gap-2 transition-colors"
            >
              ← Back to search
            </button>

            {/* Term Header Card */}
            <div className="bg-white border border-gray-200 rounded-xl p-8 shadow-sm">
              <h1 className="text-5xl text-gray-900 mb-4">{results.term}</h1>
              <div className="flex flex-wrap items-center gap-4 text-gray-600">
                <HoverCard
                  content={
                    <div>
                      <p className="font-medium mb-2">First Recorded</p>
                      <p className="text-sm text-gray-600">
                        Based on earliest appearance across Google Books, Urban Dictionary, Wikipedia,
                        and other sources.
                      </p>
                    </div>
                  }
                >
                  <div className="flex items-center gap-2 cursor-help hover:text-gray-900 transition-colors">
                    <Calendar className="w-5 h-5" />
                    <span className="font-medium">{results.firstRecorded}</span>
                    <Info className="w-3 h-3 text-gray-400" />
                  </div>
                </HoverCard>

                {results.modernResurgence && (
                  <HoverCard
                    content={
                      <div>
                        <p className="font-medium mb-2">Modern Resurgence</p>
                        <p className="text-sm text-gray-600">
                          {results.resurgenceContext || 'Recent spike in popularity or usage.'}
                        </p>
                      </div>
                    }
                  >
                    <div className="flex items-center gap-2 cursor-help hover:text-gray-900 transition-colors">
                      <TrendingUp className="w-5 h-5 text-green-600" />
                      <span>Resurged: {results.modernResurgence}</span>
                      <Info className="w-3 h-3 text-gray-400" />
                    </div>
                  </HoverCard>
                )}
              </div>
            </div>

            {/* Definition & Etymology */}
            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <BookOpen className="w-5 h-5 text-gray-600" />
                <h3 className="text-xl text-gray-900">Definition</h3>
              </div>
              <p className="text-gray-700 leading-relaxed text-lg">{results.originalMeaning}</p>
              {results.etymology && (
                <p className="text-sm text-gray-500 mt-3 italic">{results.etymology}</p>
              )}
            </div>

            {/* Charts Section */}
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
              <div className="p-6 border-b border-gray-100">
                <h3 className="text-xl font-medium text-gray-900">Usage Over Time</h3>
                <p className="text-sm text-gray-500 mt-1">
                  Historical data from published books and online interest
                </p>
              </div>

              {/* Books Usage Chart */}
              {results.trendData && results.trendData.length > 0 && (
                <div className="p-6 border-b border-gray-100">
                  <div className="flex items-center gap-2 mb-4">
                    <BookOpen className="w-4 h-4 text-gray-500" />
                    <h4 className="text-sm font-medium text-gray-700">Published Books</h4>
                    <HoverCard
                      content={
                        <div>
                          <p className="font-medium mb-2">Google Books Ngram</p>
                          <p className="text-sm text-gray-600">
                            Shows how frequently this term appeared in books published each year.
                            Values are normalized per million words.
                          </p>
                        </div>
                      }
                    >
                      <Info className="w-3 h-3 text-gray-400 cursor-help" />
                    </HoverCard>
                  </div>
                  <ResponsiveContainer width="100%" height={150}>
                    <AreaChart data={results.trendData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                      <defs>
                        <linearGradient id="ngramGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6b7280" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="#6b7280" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                      <XAxis
                        dataKey="year"
                        stroke="#9ca3af"
                        style={{ fontSize: '11px' }}
                        tickLine={false}
                      />
                      <YAxis stroke="#9ca3af" style={{ fontSize: '11px' }} tickLine={false} axisLine={false} />
                      <Tooltip content={<NgramTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="interest"
                        stroke="#6b7280"
                        strokeWidth={2}
                        fill="url(#ngramGradient)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                  <p className="text-xs text-gray-400 mt-2">{results.dataSource}</p>
                </div>
              )}

              {/* Search Trends Chart (Wikipedia Pageviews) */}
              {results.searchTrendsData && results.searchTrendsData.length > 0 && (
                <div className="p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Eye className="w-4 h-4 text-blue-500" />
                    <h4 className="text-sm font-medium text-gray-700">Online Interest</h4>
                    <HoverCard
                      content={
                        <div>
                          <p className="font-medium mb-2">Wikipedia Pageviews</p>
                          <p className="text-sm text-gray-600">
                            Shows relative interest based on Wikipedia page views. 100 = peak interest
                            year. This reflects when people actively looked up information about this term.
                          </p>
                        </div>
                      }
                    >
                      <Info className="w-3 h-3 text-gray-400 cursor-help" />
                    </HoverCard>
                  </div>
                  <ResponsiveContainer width="100%" height={150}>
                    <AreaChart
                      data={results.searchTrendsData}
                      margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
                    >
                      <defs>
                        <linearGradient id="trendsGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                      <XAxis
                        dataKey="year"
                        stroke="#9ca3af"
                        style={{ fontSize: '11px' }}
                        tickLine={false}
                      />
                      <YAxis
                        stroke="#9ca3af"
                        style={{ fontSize: '11px' }}
                        tickLine={false}
                        axisLine={false}
                        domain={[0, 100]}
                      />
                      <Tooltip content={<SearchTrendsTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="interest"
                        stroke="#3b82f6"
                        strokeWidth={2}
                        fill="url(#trendsGradient)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                  <p className="text-xs text-gray-400 mt-2">{results.searchTrendsSource}</p>
                </div>
              )}
            </div>

            {/* Historical Timeline */}
            <CollapsibleSection title="Meaning Evolution" icon={Clock} defaultOpen={true}>
              <div className="space-y-4">
                {results.meaningEvolution.map((evolution, idx) => (
                  <div key={idx} className="flex gap-4 group">
                    <div className="flex-shrink-0 w-24">
                      <span className="text-sm font-medium text-gray-900 bg-gray-100 px-2 py-1 rounded">
                        {evolution.period}
                      </span>
                    </div>
                    <div className="flex-1 border-l-2 border-gray-200 pl-4 group-hover:border-gray-400 transition-colors">
                      <p className="text-gray-700">{evolution.meaning}</p>
                      {evolution.source && (
                        <p className="text-xs text-gray-400 mt-1">Source: {evolution.source}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CollapsibleSection>

            {/* Urban Dictionary Section */}
            {results.sources.urbandictionary?.success &&
              results.sources.urbandictionary.data?.definitions && (
                <CollapsibleSection
                  title="Urban Dictionary"
                  icon={MessageSquare}
                  defaultOpen={true}
                >
                  <div className="space-y-4">
                    {results.sources.urbandictionary.data.definitions.slice(0, 2).map((def, idx) => (
                      <div
                        key={idx}
                        className="p-4 bg-gray-50 rounded-lg border border-gray-100"
                      >
                        <p className="text-gray-800">{def.definition}</p>
                        {def.example && (
                          <p className="text-sm text-gray-500 italic mt-2 pl-3 border-l-2 border-gray-200">
                            &ldquo;{def.example}&rdquo;
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </CollapsibleSection>
              )}

            {/* Wikipedia Section */}
            {results.sources.wikipedia?.success && results.sources.wikipedia.data?.extract && (
              <CollapsibleSection title="Wikipedia" icon={ExternalLink} defaultOpen={false}>
                <div>
                  <p className="text-gray-700 leading-relaxed">
                    {results.sources.wikipedia.data.extract}
                  </p>
                  {results.sources.wikipedia.data.title && (
                    <a
                      href={`https://en.wikipedia.org/wiki/${encodeURIComponent(
                        results.sources.wikipedia.data.title
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 mt-4 text-sm text-blue-600 hover:text-blue-800"
                    >
                      Read more on Wikipedia
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </CollapsibleSection>
            )}

            {/* All Definitions */}
            {results.sources.wiktionary?.success &&
              results.sources.wiktionary.data?.definitions &&
              results.sources.wiktionary.data.definitions.length > 1 && (
                <CollapsibleSection
                  title="All Definitions"
                  icon={BookOpen}
                  badge={`${results.sources.wiktionary.data.definitions.length} found`}
                  defaultOpen={false}
                >
                  <div className="space-y-3">
                    {results.sources.wiktionary.data.definitions.map((def, idx) => (
                      <div key={idx} className="flex gap-3">
                        <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded h-fit">
                          {def.partOfSpeech}
                        </span>
                        <div>
                          <p className="text-gray-700">{def.definition}</p>
                          {def.examples && def.examples.length > 0 && (
                            <p className="text-sm text-gray-500 italic mt-1">
                              e.g., &ldquo;{def.examples[0]}&rdquo;
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CollapsibleSection>
              )}

            {/* Why This Feels New */}
            {results.whyFeelsNew && (
              <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-8 shadow-sm">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  <h3 className="text-xl font-medium text-gray-900">Why this feels new</h3>
                </div>
                <p className="text-gray-700 leading-relaxed text-lg">{results.whyFeelsNew}</p>
              </div>
            )}

            {/* Data Sources */}
            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <h3 className="text-sm font-medium text-gray-700 mb-3">Sources</h3>
              <div className="flex flex-wrap gap-2">
                {getSuccessfulSources().map((source) => (
                  <span
                    key={source}
                    className="px-3 py-1 text-sm bg-gray-100 text-gray-600 rounded-full"
                  >
                    {source}
                  </span>
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-3">
                No AI was used in data collection.
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 mt-20 py-8 bg-white">
        <div className="max-w-4xl mx-auto px-4 text-center text-sm text-gray-600">
          <p>A thoughtful exploration of language and culture.</p>
        </div>
      </footer>
    </div>
  );
}
