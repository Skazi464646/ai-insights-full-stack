import { IsString, IsArray, IsOptional, IsNumber, Min, Max, IsObject } from 'class-validator';
import { Type } from 'class-transformer';

export class ModelParamsDto {
  @IsNumber()
  @Min(0)
  @Max(2)
  temperature: number;

  @IsNumber()
  @Min(1)
  @Max(4000)
  maxTokens: number;

  @IsNumber()
  @Min(0)
  @Max(1)
  topP: number;

  @IsOptional()
  @IsNumber()
  seed?: number;
}

export class StreamRequestDto {
  @IsString()
  prompt: string;

  @IsOptional()
  @IsString()
  systemPrompt?: string;

  @IsArray()
  @IsString({ each: true })
  models: string[];

  @IsObject()
  @Type(() => ModelParamsDto)
  params: ModelParamsDto;
}