import { Injectable, Logger } from '@nestjs/common';
import { Observable, merge, EMPTY } from 'rxjs';
import { OpenAiProvider } from './providers/openai.provider';
import { CohereProvider } from './providers/cohere.provider';
import { HuggingFaceProvider } from './providers/huggingface.provider';
import { AiProvider, StreamChunk, StreamRequest } from './interfaces/ai-provider.interface';
import { StreamRequestDto } from './dto/stream-request.dto';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly providers: Map<string, AiProvider> = new Map();

  constructor(
    private readonly openAiProvider: OpenAiProvider,
    private readonly cohereProvider: CohereProvider,
    private readonly huggingFaceProvider: HuggingFaceProvider,
  ) {
    // Register providers
    this.providers.set('openai', openAiProvider);
    this.providers.set('cohere', cohereProvider);
    this.providers.set('huggingface', huggingFaceProvider);
  }

  /**
   * Stream completions from multiple models in parallel
   */
  streamCompletions(requestDto: StreamRequestDto): Observable<StreamChunk> {
    const { prompt, systemPrompt, models, params } = requestDto;
    const conversationId = this.generateConversationId();

    const streams: Observable<StreamChunk>[] = [];

    for (const modelId of models) {
      const provider = this.findProviderForModel(modelId);
      
      if (!provider) {
        this.logger.warn(`No provider found for model: ${modelId}`);
        continue;
      }

      if (!provider.isModelSupported(modelId)) {
        this.logger.warn(`Model ${modelId} not supported by provider ${provider.name}`);
        continue;
      }

      const streamRequest: StreamRequest = {
        prompt,
        systemPrompt,
        model: modelId,
        params,
        conversationId,
      };

      this.logger.log(`Starting stream for model: ${modelId} using provider: ${provider.name}`);
      streams.push(provider.streamCompletion(streamRequest));
    }

    if (streams.length === 0) {
      this.logger.warn('No valid providers found for the requested models');
      return EMPTY;
    }

    // Merge all streams to handle multiple models concurrently
    return merge(...streams);
  }

  /**
   * Get all available models across all providers
   */
  getAvailableModels(): Array<{ id: string; name: string; provider: string }> {
    const models: Array<{ id: string; name: string; provider: string }> = [];

    for (const [providerName, provider] of this.providers) {
      for (const modelId of provider.supportedModels) {
        models.push({
          id: modelId,
          name: this.formatModelName(modelId),
          provider: providerName,
        });
      }
    }

    return models;
  }

  /**
   * Find the appropriate provider for a given model
   */
  private findProviderForModel(modelId: string): AiProvider | null {
    for (const provider of this.providers.values()) {
      if (provider.isModelSupported(modelId)) {
        return provider;
      }
    }
    return null;
  }

  /**
   * Generate a unique conversation ID
   */
  private generateConversationId(): string {
    return `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Format model ID into a human-readable name
   */
  private formatModelName(modelId: string): string {
    const nameMap: Record<string, string> = {
      'gpt-4o': 'GPT-4o',
      'gpt-4o-mini': 'GPT-4o Mini',
      'gpt-4-turbo': 'GPT-4 Turbo',
      'gpt-3.5-turbo': 'GPT-3.5 Turbo',
      'command-r-plus': 'Command R+',
      'command-r': 'Command R',
      'command-light': 'Command Light',
      'command-nightly': 'Command Nightly',
      'mistral-7b-instruct': 'Mistral 7B Instruct',
      'codellama/CodeLlama-7b-Instruct-hf': 'CodeLlama 7B',
      'microsoft/DialoGPT-medium': 'DialoGPT Medium',
      'meta-llama/Llama-2-7b-chat-hf': 'Llama 2 7B Chat',
    };

    return nameMap[modelId] || modelId;
  }
}