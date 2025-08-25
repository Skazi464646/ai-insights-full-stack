import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Observable, catchError, of } from 'rxjs';
import { HfInference } from '@huggingface/inference';
import { AiProvider, StreamChunk, StreamRequest } from '../interfaces/ai-provider.interface';

@Injectable()
export class HuggingFaceProvider implements AiProvider {
  private readonly logger = new Logger(HuggingFaceProvider.name);
  private readonly hf: HfInference;

  readonly name = 'huggingface';
  readonly supportedModels = [
    'mistral-7b-instruct',
    'codellama/CodeLlama-7b-Instruct-hf',
    'microsoft/DialoGPT-medium',
    'meta-llama/Llama-2-7b-chat-hf'
  ];

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get('HUGGINGFACE_API_KEY');
    if (!apiKey) {
      this.logger.warn('HuggingFace API key not found. HuggingFace provider will not work.');
    }

    this.hf = new HfInference(apiKey || 'dummy-key');
  }

  isModelSupported(model: string): boolean {
    return this.supportedModels.includes(model);
  }

  streamCompletion(request: StreamRequest): Observable<StreamChunk> {
    const { prompt, systemPrompt, model, params, conversationId } = request;

    if (!this.configService.get('HUGGINGFACE_API_KEY')) {
      return of({
        model,
        provider: this.name,
        token: '',
        tps: 0,
        cumulativeTokens: 0,
        elapsedMs: 0,
        conversationId,
        error: 'HuggingFace API key not configured',
      });
    }

    return new Observable<StreamChunk>((subscriber) => {
      const startTime = Date.now();
      let tokenCount = 0;

      // Format prompt for instruct models
      let formattedPrompt = prompt;
      if (systemPrompt) {
        formattedPrompt = `[INST] <<SYS>>\n${systemPrompt}\n<</SYS>>\n\n${prompt} [/INST]`;
      } else {
        formattedPrompt = `[INST] ${prompt} [/INST]`;
      }

      (async () => {
        try {
          const stream = this.hf.textGenerationStream({
            model,
            inputs: formattedPrompt,
            parameters: {
              temperature: params.temperature,
              max_new_tokens: params.maxTokens,
              top_p: params.topP,
              return_full_text: false,
              do_sample: true,
            },
          });

          for await (const chunk of stream) {
            if (chunk.token && !chunk.token.special) {
              tokenCount++;
              const elapsedMs = Date.now() - startTime;
              const tps = tokenCount / (elapsedMs / 1000) || 0;

              subscriber.next({
                model,
                provider: this.name,
                token: chunk.token.text,
                tps,
                cumulativeTokens: tokenCount,
                elapsedMs,
                conversationId,
              });

              // Check if this is the last token
              if (chunk.generated_text !== undefined || tokenCount >= params.maxTokens) {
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
          }
        } catch (error) {
          this.logger.error(`HuggingFace streaming error: ${error.message}`, error.stack);
          
          // For HuggingFace, fall back to non-streaming if streaming fails
          try {
            const result = await this.hf.textGeneration({
              model,
              inputs: formattedPrompt,
              parameters: {
                temperature: params.temperature,
                max_new_tokens: params.maxTokens,
                top_p: params.topP,
                return_full_text: false,
              },
            });

            const generatedText = result.generated_text || '';
            const words = generatedText.split(' ');
            const finalElapsed = Date.now() - startTime;
            const estimatedCost = this.calculateCost(model, words.length);

            // Send as single chunk since streaming failed
            subscriber.next({
              model,
              provider: this.name,
              token: generatedText,
              tps: words.length / (finalElapsed / 1000) || 0,
              cumulativeTokens: words.length,
              elapsedMs: finalElapsed,
              conversationId,
              finishReason: 'stop',
              final: true,
              cost: estimatedCost,
            });
            
            subscriber.complete();
          } catch (fallbackError) {
            subscriber.next({
              model,
              provider: this.name,
              token: '',
              tps: 0,
              cumulativeTokens: 0,
              elapsedMs: Date.now() - startTime,
              conversationId,
              error: `HuggingFace API error: ${fallbackError.message}`,
            });
            subscriber.complete();
          }
        }
      })();
    }).pipe(
      catchError((error) => {
        this.logger.error(`HuggingFace provider error: ${error.message}`, error.stack);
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
    // HuggingFace Inference API has different pricing - simplified calculation
    const costPerToken: Record<string, number> = {
      'mistral-7b-instruct': 0.000001,
      'codellama/CodeLlama-7b-Instruct-hf': 0.000001,
      'microsoft/DialoGPT-medium': 0.0000005,
      'meta-llama/Llama-2-7b-chat-hf': 0.000001,
    };

    return (costPerToken[model] || 0.000001) * tokens;
  }
}