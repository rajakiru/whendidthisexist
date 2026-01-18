import { AggregatedResult } from '@/types';

// AI Summary generator - uses the aggregated data to create
// a "Why this feels new" narrative

export interface AISummaryConfig {
  provider: 'openai' | 'anthropic' | 'none';
  apiKey?: string;
  model?: string;
}

export function buildPrompt(result: AggregatedResult): string {
  const facts: string[] = [];

  // Add facts about the term
  facts.push(`Term: "${result.term}"`);
  facts.push(`First recorded: ${result.firstRecorded}`);
  facts.push(`Original meaning: ${result.originalMeaning}`);

  if (result.etymology) {
    facts.push(`Etymology: ${result.etymology}`);
  }

  // Add meaning evolution
  if (result.meaningEvolution.length > 0) {
    facts.push('Meaning evolution:');
    for (const m of result.meaningEvolution) {
      facts.push(`- ${m.period}: ${m.meaning}`);
    }
  }

  // Add Urban Dictionary context if available
  if (result.sources.urbandictionary?.success) {
    const ud = result.sources.urbandictionary.data;
    if (ud?.earliestDate) {
      facts.push(`First appeared on Urban Dictionary: ${ud.earliestDate}`);
    }
    if (ud?.definitions?.[0]) {
      facts.push(`Modern slang meaning: ${ud.definitions[0].definition}`);
    }
  }

  // Add trend context
  if (result.sources.ngram?.success && result.sources.ngram.data) {
    const ngram = result.sources.ngram.data;
    if (ngram.firstAppearance) {
      facts.push(`First appeared in books: ${ngram.firstAppearance}`);
    }
    if (ngram.peakYear) {
      facts.push(`Peak usage in books: ${ngram.peakYear}`);
    }
  }

  if (result.modernResurgence) {
    facts.push(`Modern resurgence: ${result.modernResurgence} (${result.resurgenceContext || 'various contexts'})`);
  }

  const prompt = `Based on these historical facts about the word/term "${result.term}", write a brief, engaging 2-3 sentence explanation of why this term might feel "new" to people today, even though it has existed for much longer. Focus on the cultural/social reasons for its perceived newness.

Facts:
${facts.join('\n')}

Write in a informative but accessible tone. Do not use bullet points - write in prose. Do not start with "The term" - be more creative with the opening.`;

  return prompt;
}

// Generate summary without AI (rule-based fallback)
export function generateRuleBasedSummary(result: AggregatedResult): string {
  const parts: string[] = [];
  const term = result.term;

  // Opening based on age
  const firstYear = parseInt(result.firstRecorded) || 0;
  const currentYear = new Date().getFullYear();
  const age = currentYear - firstYear;

  if (firstYear && age > 100) {
    parts.push(`Despite feeling fresh to many, "${term}" has been part of the English language for over ${Math.floor(age / 10) * 10} years.`);
  } else if (firstYear && age > 20) {
    parts.push(`While "${term}" may seem like recent slang, it actually dates back to ${result.firstRecorded}.`);
  } else {
    parts.push(`The term "${term}" has been documented since ${result.firstRecorded}.`);
  }

  // Explain the resurgence
  if (result.sources.urbandictionary?.success && result.sources.urbandictionary.data?.definitions?.length) {
    const udYear = result.sources.urbandictionary.data.earliestDate
      ? new Date(result.sources.urbandictionary.data.earliestDate).getFullYear()
      : null;

    if (udYear && udYear >= 2015) {
      parts.push(`Its viral spread through social media platforms starting around ${udYear} introduced it to younger audiences who hadn't encountered it before, making it feel like a brand new invention.`);
    } else {
      parts.push(`The term gained renewed attention through internet culture and social media, reaching audiences who may not have encountered it in its earlier forms.`);
    }
  } else if (result.modernResurgence) {
    parts.push(`A resurgence in ${result.modernResurgence} through ${result.resurgenceContext || 'modern media'} brought it back into the spotlight.`);
  }

  // Add context about meaning change
  if (result.meaningEvolution.length > 1) {
    const first = result.meaningEvolution[0];
    const last = result.meaningEvolution[result.meaningEvolution.length - 1];
    if (first.meaning !== last.meaning) {
      parts.push(`The shift from its original meaning to contemporary usage helps explain why it can feel unfamiliar even to those who've encountered older variations.`);
    }
  }

  return parts.join(' ');
}

// Call AI provider for summary (optional)
export async function generateAISummary(
  result: AggregatedResult,
  config: AISummaryConfig
): Promise<string> {
  // If no AI configured, use rule-based
  if (config.provider === 'none' || !config.apiKey) {
    return generateRuleBasedSummary(result);
  }

  const prompt = buildPrompt(result);

  try {
    if (config.provider === 'openai') {
      return await callOpenAI(prompt, config.apiKey, config.model || 'gpt-3.5-turbo');
    } else if (config.provider === 'anthropic') {
      return await callAnthropic(prompt, config.apiKey, config.model || 'claude-3-haiku-20240307');
    }
  } catch (error) {
    console.error('AI summary generation failed, falling back to rule-based:', error);
    return generateRuleBasedSummary(result);
  }

  return generateRuleBasedSummary(result);
}

async function callOpenAI(prompt: string, apiKey: string, model: string): Promise<string> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: 'system',
          content: 'You are a helpful assistant that explains word origins and cultural trends in an engaging way.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      max_tokens: 200,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || generateRuleBasedSummary({} as AggregatedResult);
}

async function callAnthropic(prompt: string, apiKey: string, model: string): Promise<string> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 200,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Anthropic API error: ${response.status}`);
  }

  const data = await response.json();
  return data.content?.[0]?.text || generateRuleBasedSummary({} as AggregatedResult);
}
