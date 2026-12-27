import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-3.5-flash-lite';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check your API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const status = (error as { status?: number })?.status;
      const isTransient = status === 429 || status === 500 || status === 503;
      if (!isTransient || attempt === maxAttempts) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    }
  }
  throw lastError;
}

function formatGeminiError(error: unknown): { statusCode: number; message: string } {
  const errObj = error as { status?: number; message?: string };
  const rawMessage = errObj?.message || 'An unexpected error occurred while contacting Gemini.';
  const status = typeof errObj?.status === 'number' ? errObj.status : 500;

  if (rawMessage.includes('GEMINI_API_KEY is not configured')) {
    return { statusCode: 503, message: rawMessage };
  }
  if (status === 403 || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID')) {
    return {
      statusCode: 403,
      message:
        'Gemini API key was rejected. Please verify your API key in the Settings > Secrets panel.',
    };
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      statusCode: 429,
      message:
        'Gemini API rate limit or quota reached. Please wait a moment or check your billing-enabled API key in Settings > Secrets.',
    };
  }
  return {
    statusCode: status >= 400 && status < 600 ? status : 500,
    message: rawMessage,
  };
}

interface FeedWordInput {
  word: string;
  definition?: string;
  status?: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/gemini/autofill', async (req: Request, res: Response) => {
    const rawWord = typeof req.body?.word === 'string' ? req.body.word.trim() : '';
    if (!rawWord) {
      res.status(400).json({ error: 'Please enter an English word to auto-fill.' });
      return;
    }
    if (rawWord.length > 80) {
      res.status(400).json({ error: 'Word is too long. Please enter a single word or short phrase.' });
      return;
    }

    try {
      const ai = getGeminiClient();
      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: MODEL_NAME,
          system_instruction:
            'You are a concise, authoritative English-to-English learner dictionary editor. Return accurate, clear, everyday English explanations with standard IPA phonetics, 2 to 3 natural synonyms, and 1 vivid, realistic example sentence that uses the word naturally.',
          input: `Provide an English-to-English dictionary entry for the word or phrase: "${rawWord}".`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                word: {
                  type: 'string',
                  description: 'The canonical lowercase spelling of the English word.',
                },
                partOfSpeech: {
                  type: 'string',
                  description: 'Primary part of speech (e.g., noun, verb, adjective, adverb).',
                },
                phonetic: {
                  type: 'string',
                  description: 'IPA pronunciation enclosed in slashes, e.g., /ɪˈfem.ər.əl/.',
                },
                definition: {
                  type: 'string',
                  description: 'A concise, crystal-clear English-to-English definition (1 sentence).',
                },
                synonyms: {
                  type: 'array',
                  items: { type: 'string' },
                  description: '2 to 3 accurate single-word or short-phrase synonyms.',
                },
                example: {
                  type: 'string',
                  description: 'One natural, clear example sentence demonstrating the word in context.',
                },
              },
              required: ['word', 'partOfSpeech', 'phonetic', 'definition', 'synonyms', 'example'],
            },
          },
        })
      );

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty dictionary response.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        word?: string;
        partOfSpeech?: string;
        phonetic?: string;
        definition?: string;
        synonyms?: string[];
        example?: string;
      };

      res.json({
        word: (parsed.word || rawWord).trim(),
        partOfSpeech: (parsed.partOfSpeech || '').trim(),
        phonetic: (parsed.phonetic || '').trim(),
        definition: (parsed.definition || '').trim(),
        synonyms: Array.isArray(parsed.synonyms)
          ? parsed.synonyms.map((s) => String(s).trim()).filter(Boolean).slice(0, 4)
          : [],
        example: (parsed.example || '').trim(),
      });
    } catch (error) {
      const { statusCode, message } = formatGeminiError(error);
      res.status(statusCode).json({ error: message });
    }
  });

  app.post('/api/gemini/feed', async (req: Request, res: Response) => {
    const rawWords = Array.isArray(req.body?.words) ? (req.body.words as FeedWordInput[]) : [];
    const cleanedWords = rawWords
      .filter((item) => item && typeof item.word === 'string' && item.word.trim().length > 0)
      .slice(0, 12)
      .map((item) => ({
        word: item.word.trim(),
        definition: typeof item.definition === 'string' ? item.definition.trim() : '',
        status: typeof item.status === 'string' ? item.status : 'New',
      }));

    if (cleanedWords.length === 0) {
      res.status(400).json({ error: 'Add at least one word to your Word Bank before generating a feed batch.' });
      return;
    }

    const preferredFormat =
      typeof req.body?.preferredFormat === 'string' &&
      ['story', 'news', 'lyrics', 'script'].includes(req.body.preferredFormat)
        ? req.body.preferredFormat
        : 'all';

    const wordListPrompt = cleanedWords
      .map((w) => `- ${w.word} (${w.status}): ${w.definition || 'English vocabulary term'}`)
      .join('\n');

    const formatInstruction =
      preferredFormat === 'all'
        ? 'Generate exactly 4 distinct items—one for each format: "story" (micro-fiction paragraph), "news" (realistic mini news snippet), "lyrics" (short original song verse & chorus with line breaks), and "script" (short 30-second TikTok/YouTube spoken monologue or dialogue).'
        : `Generate exactly 3 distinct items, all in the "${preferredFormat}" format, exploring varied engaging topics.`;

    try {
      const ai = getGeminiClient();
      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: MODEL_NAME,
          system_instruction:
            'You are a creative editorial writer crafting short, engaging, natural English reading pieces for vocabulary learners. Weave the target vocabulary words seamlessly into realistic prose, news, lyrics, and spoken scripts. Always use the exact target words (or standard natural forms) accurately in context—never awkwardly force them or define them inline. Keep each piece crisp (65 to 115 words).',
          input: `Target vocabulary words (prioritize words marked New and Learning):\n${wordListPrompt}\n\n${formatInstruction}\nEach item must naturally weave in 2 to 4 words from the target list above.`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                items: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      format: {
                        type: 'string',
                        enum: ['story', 'news', 'lyrics', 'script'],
                        description: 'Content format type.',
                      },
                      title: {
                        type: 'string',
                        description: 'Engaging concise headline or title.',
                      },
                      subtitle: {
                        type: 'string',
                        description: 'Short editorial descriptor (e.g., "Micro-fiction · 1 min read").',
                      },
                      content: {
                        type: 'string',
                        description: 'The body text naturally incorporating the target vocabulary words.',
                      },
                      targetWords: {
                        type: 'array',
                        items: { type: 'string' },
                        description: 'List of target words included in this item.',
                      },
                    },
                    required: ['format', 'title', 'subtitle', 'content', 'targetWords'],
                  },
                },
              },
              required: ['items'],
            },
          },
        })
      );

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty feed response.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        items?: Array<{
          format?: string;
          title?: string;
          subtitle?: string;
          content?: string;
          targetWords?: string[];
        }>;
      };

      const validFormats = new Set(['story', 'news', 'lyrics', 'script']);
      const now = new Date().toISOString();
      const items = (Array.isArray(parsed.items) ? parsed.items : [])
        .filter((item) => item && typeof item.title === 'string' && typeof item.content === 'string')
        .map((item, idx) => ({
          id: `gen-${Date.now()}-${idx}`,
          format: validFormats.has(item.format || '') ? item.format : 'story',
          title: item.title!.trim(),
          subtitle: typeof item.subtitle === 'string' ? item.subtitle.trim() : undefined,
          content: item.content!.trim(),
          targetWords: Array.isArray(item.targetWords)
            ? item.targetWords.map((w) => String(w).trim()).filter(Boolean)
            : [],
          bookmarked: false,
          createdAt: now,
        }));

      if (items.length === 0) {
        res.status(502).json({ error: 'Gemini did not return valid feed cards. Please try again.' });
        return;
      }

      res.json({ items });
    } catch (error) {
      const { statusCode, message } = formatGeminiError(error);
      res.status(statusCode).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lexicon server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
