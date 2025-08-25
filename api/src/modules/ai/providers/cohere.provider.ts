import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Observable, catchError, of } from 'rxjs';
import { CohereClient } from 'cohere-ai';
import { AiProvider, StreamChunk, StreamRequest } from '../interfaces/ai-provider.interface';

@Injectable()
export class CohereProvider implements AiProvider {
  private readonly logger = new Logger(CohereProvider.name);
  private readonly cohere: CohereClient;

  readonly name = 'cohere';
  readonly supportedModels = [
    'command-r-plus',
    'command-r',
    'command-light',
    'command-nightly'
  ];

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get('COHERE_API_KEY');
    if (!apiKey) {
      this.logger.warn('Cohere API key not found. Cohere provider will not work.');
    }

    this.cohere = new CohereClient({
      token: apiKey || 'dummy-key',
    });
  }

  isModelSupported(model: string): boolean {
    return this.supportedModels.includes(model);
  }

  streamCompletion(request: StreamRequest): Observable<StreamChunk> {
    const { prompt, systemPrompt, model, params, conversationId } = request;

    if (!this.configService.get('COHERE_API_KEY')) {
      return of({
        model,
        provider: this.name,
        token: '',
        tps: 0,
        cumulativeTokens: 0,
        elapsedMs: 0,
        conversationId,
        error: 'Cohere API key not configured',
      });
    }

    return new Observable<StreamChunk>((subscriber) => {
      const startTime = Date.now();
      let tokenCount = 0;

      // Prepare the message
      let fullPrompt = prompt;
      if (systemPrompt) {
        fullPrompt = `${systemPrompt}\n\nUser: ${prompt}\nAssistant:`;
      }

      (async () => {
        try {
          const streamRequest = await this.cohere.chatStream({
            model,
            message: fullPrompt,
            temperature: params.temperature,
            maxTokens: params.maxTokens,
            preamble: systemPrompt,
            seed: params.seed,
          });

          for await (const chunk of streamRequest) {
            if (chunk.eventType === 'text-generation') {
              tokenCount++;
              const elapsedMs = Date.now() - startTime;
              const tps = tokenCount / (elapsedMs / 1000) || 0;

              subscriber.next({
                model,
                provider: this.name,
                token: chunk.text || '',
                tps,
                cumulativeTokens: tokenCount,
                elapsedMs,
                conversationId,
              });
            } else if (chunk.eventType === 'stream-end') {
              const finalElapsed = Date.now() - startTime;
              const finalTps = tokenCount / (finalElapsed / 1000) || 0;
              const estimatedCost = this.calculateCost(model, tokenCount);

              subscriber.next({
                model,
                provider: this.name,
                token: '',
                tps: finalTps,
                cumulativeTokens: tokenCount,
                elapsedMs: finalElapsed,
                conversationId,
                finishReason: 'stop',
                final: true,
                cost: estimatedCost,
              });
              
              subscriber.complete();
              break;
            }
          }
        } catch (error) {
          this.logger.error(`Cohere streaming error: ${error.message}`, error.stack);
          subscriber.next({
            model,
            provider: this.name,
            token: '',
            tps: 0,
            cumulativeTokens: tokenCount,
            elapsedMs: Date.now() - startTime,
            conversationId,
            error: `Cohere API error: ${error.message}`,
          });
          subscriber.complete();
        }
      })();
    }).pipe(
      catchError((error) => {
        this.logger.error(`Cohere provider error: ${error.message}`, error.stack);
        return of({
          model: request.model,
          provider: this.name,
          token: '',
          tps: 0,
          cumulativeTokens: 0,
          elapsedMs: 0,
          conversationId: request.conversationId,
          error: `Provider error: ${error.message}`,
        });
      })
    );
  }

  private calculateCost(model: string, tokens: number): number {
    // Simplified cost calculation - in production, use actual pricing
    const costPerToken: Record<string, number> = {
      'command-r-plus': 0.00003,
      'command-r': 0.00001,
      'command-light': 0.000003,
      'command-nightly': 0.00002,
    };

    return (costPerToken[model] || 0.00001) * tokens;
  }
}