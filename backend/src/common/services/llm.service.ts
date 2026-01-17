import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { ChatCompletionMessageParam } from 'openai/resources/chat/completions';

/**
 * LLMService handles chat completions using a local model.
 *
 * Uses OpenAI-compatible API for local inference servers.
 */
@Injectable()
export class LLMService {
  private readonly logger = new Logger(LLMService.name);
  private readonly client: OpenAI;
  private readonly model: string;
  private readonly maxTokens: number;
  private readonly temperature: number;

  constructor(private readonly configService: ConfigService) {
    const baseUrl = this.configService.get<string>('llm.baseUrl');
    const apiKey = this.configService.get<string>('llm.apiKey');
    this.model = this.configService.get<string>('llm.model') || 'granite-tiny';
    this.maxTokens = this.configService.get<number>('llm.maxTokens') || 2048;
    this.temperature = this.configService.get<number>('llm.temperature') || 0.7;

    this.client = new OpenAI({
      baseURL: baseUrl,
      apiKey: apiKey || 'not-needed',
    });

    this.logger.log(`Initialized with model: ${this.model} at ${baseUrl}`);
  }

  /**
   * Generate a chat completion
   */
  async chat(
    messages: ChatCompletionMessageParam[],
    options?: {
      maxTokens?: number;
      temperature?: number;
    },
  ): Promise<string> {
    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages,
        max_tokens: options?.maxTokens || this.maxTokens,
        temperature: options?.temperature || this.temperature,
      });

      return response.choices[0]?.message?.content || '';
    } catch (error) {
      this.logger.error(`Chat completion failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Generate a completion with structured JSON output
   */
  async chatWithJson<T>(
    messages: ChatCompletionMessageParam[],
    options?: {
      maxTokens?: number;
      temperature?: number;
    },
  ): Promise<T> {
    const response = await this.chat(messages, {
      ...options,
      temperature: options?.temperature ?? 0.1, // Lower temp for structured output
    });

    // Extract JSON from response (handle markdown code blocks)
    const jsonMatch = response.match(/```(?:json)?\s*([\s\S]*?)```/) || [
      null,
      response,
    ];
    const jsonStr = jsonMatch[1]?.trim() || response.trim();

    try {
      return JSON.parse(jsonStr) as T;
    } catch {
      this.logger.warn(`Failed to parse JSON response: ${response}`);
      throw new Error('Failed to parse LLM response as JSON');
    }
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<boolean> {
    try {
      await this.chat([{ role: 'user', content: 'Hi' }], { maxTokens: 10 });
      return true;
    } catch {
      return false;
    }
  }
}
