import OpenAI from 'openai';
import { logger } from '../utils/logger';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export const generateChatCompletion = async (
  messages: ChatMessage[],
  options: {
    model?: string;
    maxTokens?: number;
    temperature?: number;
    jsonMode?: boolean;
  } = {}
): Promise<string> => {
  try {
    const response = await openai.chat.completions.create({
      model: options.model || process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
      messages,
      max_tokens: options.maxTokens || parseInt(process.env.OPENAI_MAX_TOKENS || '4000'),
      temperature: options.temperature || 0.7,
      ...(options.jsonMode && { response_format: { type: 'json_object' } })
    });

    return response.choices[0]?.message?.content || '';
  } catch (error) {
    logger.error('OpenAI API error:', error);
    throw error;
  }
};

export const generateStreamingCompletion = async (
  messages: ChatMessage[],
  onChunk: (chunk: string) => void,
  options: {
    model?: string;
    maxTokens?: number;
    temperature?: number;
  } = {}
): Promise<void> => {
  try {
    const stream = await openai.chat.completions.create({
      model: options.model || process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
      messages,
      max_tokens: options.maxTokens || parseInt(process.env.OPENAI_MAX_TOKENS || '4000'),
      temperature: options.temperature || 0.7,
      stream: true
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        onChunk(content);
      }
    }
  } catch (error) {
    logger.error('OpenAI streaming error:', error);
    throw error;
  }
};

export const generateImage = async (
  prompt: string,
  options: {
    size?: '256x256' | '512x512' | '1024x1024' | '1792x1024' | '1024x1792';
    quality?: 'standard' | 'hd';
    n?: number;
  } = {}
): Promise<string[]> => {
  try {
    const response = await openai.images.generate({
      model: 'dall-e-3',
      prompt,
      size: options.size || '1024x1024',
      quality: options.quality || 'standard',
      n: options.n || 1
    });

    return response.data.map(img => img.url || '');
  } catch (error) {
    logger.error('OpenAI image generation error:', error);
    throw error;
  }
};

export const generateEmbedding = async (text: string): Promise<number[]> => {
  try {
    const response = await openai.embeddings.create({
      model: 'text-embedding-ada-002',
      input: text
    });

    return response.data[0].embedding;
  } catch (error) {
    logger.error('OpenAI embedding error:', error);
    throw error;
  }
};
