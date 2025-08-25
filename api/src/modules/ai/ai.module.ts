import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { OpenAiProvider } from './providers/openai.provider';
import { CohereProvider } from './providers/cohere.provider';
import { HuggingFaceProvider } from './providers/huggingface.provider';

@Module({
  imports: [ConfigModule],
  controllers: [AiController],
  providers: [
    AiService,
    OpenAiProvider,
    CohereProvider,
    HuggingFaceProvider,
  ],
  exports: [AiService],
})
export class AiModule {}