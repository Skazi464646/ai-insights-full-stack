import { Controller, Post, Body, Res, Logger, Get } from '@nestjs/common';
import { Response } from 'express';
import { AiService } from './ai.service';
import { StreamRequestDto } from './dto/stream-request.dto';

@Controller('api/v1')
export class AiController {
  private readonly logger = new Logger(AiController.name);

  constructor(private readonly aiService: AiService) {}

  @Post('stream')
  async streamCompletions(
    @Body() streamRequest: StreamRequestDto,
    @Res() response: Response,
  ) {
    this.logger.log(`Stream request for models: ${streamRequest.models.join(', ')}`);

    // Set SSE headers
    response.setHeader('Content-Type', 'text/event-stream');
    response.setHeader('Cache-Control', 'no-cache, no-store, max-age=0');
    response.setHeader('Connection', 'keep-alive');
    response.setHeader('Access-Control-Allow-Origin', '*');
    response.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    response.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // Start streaming
    const stream = this.aiService.streamCompletions(streamRequest);

    const subscription = stream.subscribe({
      next: (chunk) => {
        const data = `data: ${JSON.stringify(chunk)}\n\n`;
        response.write(data);
      },
      error: (error) => {
        this.logger.error(`Streaming error: ${error.message}`, error.stack);
        const errorData = `data: ${JSON.stringify({ error: 'Streaming failed' })}\n\n`;
        response.write(errorData);
        response.write('data: [DONE]\n\n');
        response.end();
      },
      complete: () => {
        this.logger.log('Stream completed');
        response.write('data: [DONE]\n\n');
        response.end();
      },
    });

    // Handle client disconnect
    response.on('close', () => {
      this.logger.log('Client disconnected, ending stream');
      subscription.unsubscribe();
    });

    response.on('error', (error) => {
      this.logger.error(`Response error: ${error.message}`);
      subscription.unsubscribe();
    });
  }

  @Get('models')
  getAvailableModels() {
    return {
      models: this.aiService.getAvailableModels(),
    };
  }
}