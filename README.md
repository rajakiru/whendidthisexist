# When Did This Exist

A search tool that discovers the origins of words, phrases, and concepts by aggregating data from multiple sources.

## Features

- **Multi-source search**: Queries Wikipedia, Wiktionary, Urban Dictionary, Free Dictionary, and Google N-grams
- **Usage trends**: Visualizes how word usage has changed over time
- **Etymology**: Shows word origins and meaning evolution
- **Wikipedia pageviews**: Displays recent popularity data

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- Recharts (for visualizations)
- Lucide React (icons)

## Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to use the app.

## Project Structure

```
src/
├── app/
│   ├── api/search/     # Search API route
│   ├── page.tsx        # Main search UI
│   └── globals.css     # Global styles
├── lib/
│   ├── sources/        # Data source integrations
│   │   ├── wikipedia.ts
│   │   ├── wiktionary.ts
│   │   ├── urbanDictionary.ts
│   │   ├── freeDictionary.ts
│   │   ├── ngram.ts
│   │   └── wikipediaPageviews.ts
│   ├── aggregator.ts   # Combines results from all sources
│   └── aiSummary.ts    # Generates natural language summaries
└── types/
    └── index.ts        # TypeScript type definitions
```

## License

MIT
