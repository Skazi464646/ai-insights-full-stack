import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Observable, map, catchError, of } from 'rxjs';
import OpenAI from 'openai';
import { AiProvider, StreamChunk, StreamRequest } from '../interfaces/ai-provider.interface';

@Injectable()
export class OpenAiProvider implements AiProvider {
  private readonly logger = new Logger(OpenAiProvider.name);
  private readonly openai: OpenAI;

  readonly name = 'openai';
  readonly supportedModels = [
    'gpt-4o',
    'gpt-4o-mini',
    'gpt-4-turbo',
    'gpt-3.5-turbo'
  ];

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get('OPENAI_API_KEY');
    if (!apiKey) {
      this.logger.warn('OpenAI API key not found. OpenAI provider will not work.');
    }
    
    this.openai = new OpenAI({
      apiKey: apiKey || 'dummy-key',
    });
  }

  isModelSupported(model: string): boolean {
    return this.supportedModels.includes(model);
  }

  streamCompletion(request: StreamRequest): Observable<StreamChunk> {
    const { prompt, systemPrompt, model, params, conversationId } = request;

    if (!this.configService.get('OPENAI_API_KEY')) {
      return of({
        model,
        provider: this.name,
        token: '',
        tps: 0,
        cumulativeTokens: 0,
        elapsedMs: 0,
        conversationId,
        error: 'OpenAI API key not configured',
      });
    }

    return new Observable<StreamChunk>((subscriber) => {
      const startTime = Date.now();
      let tokenCount = 0;

      const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [];
      
      if (systemPrompt) {
        messages.push({ role: 'system', content: systemPrompt });
      }
      messages.push({ role: 'user', content: prompt });

      (async () => {
        try {
          const stream = await this.openai.chat.completions.create({
            model,
            messages,
            stream: true,
            temperature: params.temperature,
            max_tokens: params.maxTokens,
            top_p: params.topP,
            seed: params.seed,
          });

          for await (const chunk of stream) {
            const delta = chunk.choices[0]?.delta;
            const finishReason = chunk.choices[0]?.finish_reason;
            
            if (delta?.content) {
              tokenCount++;
              const elapsedMs = Date.now() - startTime;
              const tps = tokenCount / (elapsedMs / 1000) || 0;

              subscriber.next({
                model,
                provider: this.name,
                token: delta.content,
                tps,
                cumulativeTokens: tokenCount,
                elapsedMs,
                conversationId,
                finishReason: finishReason || undefined,
              });
            }

            if (finishReason === 'stop') {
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
          this.logger.error(`OpenAI streaming error: ${error.message}`, error.stack);
          subscriber.next({
            model,
            provider: this.name,
            token: '',
            tps: 0,
            cumulativeTokens: tokenCount,
            elapsedMs: Date.now() - startTime,
            conversationId,
            error: `OpenAI API error: ${error.message}`,
          });
          subscriber.complete();
        }
      })();
    }).pipe(
      catchError((error) => {
        this.logger.error(`OpenAI provider error: ${error.message}`, error.stack);
        return of({
          model: request.model,
          provider: this.name,
          token: '',
          tps: 0,
          cumulativeTokens: 0,
          elapsedMs: Date.now() - Date.now(),
          conversationId: request.conversationId,
          error: `Provider error: ${error.message}`,
        });
      })
    );
  }

  private calculateCost(model: string, tokens: number): number {
    // Simplified cost calculation - in production, use actual pricing
    const costPerToken: Record<string, number> = {
      'gpt-4o': 0.00005,
      'gpt-4o-mini': 0.000015,
      'gpt-4-turbo': 0.00003,
      'gpt-3.5-turbo': 0.000002,
    };

    return (costPerToken[model] || 0.00002) * tokens;
  }
}