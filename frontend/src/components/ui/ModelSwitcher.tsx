'use client';

import { useState } from 'react';
import * as Switch from '@radix-ui/react-switch';
import * as Tabs from '@radix-ui/react-tabs';
import * as Slider from '@radix-ui/react-slider';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { toggleModel, updateModelParams } from '@/store/slices/modelsSlice';

interface ModelSwitcherProps {
  className?: string;
}

export function ModelSwitcher({ className }: ModelSwitcherProps) {
  const dispatch = useAppDispatch();
  const { availableModels, selectedModels, modelParams } = useAppSelector(state => state.models);
  const [activeTab, setActiveTab] = useState('models');

  const handleModelToggle = (modelId: string) => {
    dispatch(toggleModel(modelId));
  };

  const handleParamChange = (param: string, value: number | undefined) => {
    dispatch(updateModelParams({ [param]: value }));
  };

  const getProviderIcon = (provider: string) => {
    switch (provider) {
      case 'openai':
        return '🤖';
      case 'cohere':
        return '🔮';
      case 'huggingface':
        return '🤗';
      default:
        return '⚡';
    }
  };

  return (
    <div className={`bg-card border border-border rounded-lg overflow-hidden ${className}`}>
      <Tabs.Root value={activeTab} onValueChange={setActiveTab}>
        <Tabs.List className="flex w-full bg-muted">
          <Tabs.Trigger
            value="models"
            className="flex-1 py-3 px-4 text-sm font-medium transition-colors data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=inactive]:text-muted-foreground hover:text-foreground"
          >
            Models ({selectedModels.length})
          </Tabs.Trigger>
          <Tabs.Trigger
            value="params"
            className="flex-1 py-3 px-4 text-sm font-medium transition-colors data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=inactive]:text-muted-foreground hover:text-foreground"
          >
            Parameters
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="models" className="p-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">AI Models</h3>
              <span className="text-xs text-muted-foreground">
                {selectedModels.length} of {availableModels.length} selected
              </span>
            </div>
            
            <div className="space-y-3">
              {availableModels.map((model) => {
                const isSelected = selectedModels.includes(model.id);
                return (
                  <div
                    key={model.id}
                    className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                      isSelected 
                        ? 'bg-accent border-primary' 
                        : 'bg-background border-border hover:bg-accent'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-lg">{getProviderIcon(model.provider)}</span>
                      <div>
                        <div className="text-sm font-medium text-foreground">
                          {model.name}
                        </div>
                        <div className="text-xs text-muted-foreground capitalize">
                          {model.provider} • {model.type}
                        </div>
                      </div>
                    </div>
                    
                    <Switch.Root
                      checked={isSelected}
                      onCheckedChange={() => handleModelToggle(model.id)}
                      className="w-11 h-6 bg-input rounded-full relative data-[state=checked]:bg-primary outline-none cursor-pointer"
                    >
                      <Switch.Thumb className="block w-5 h-5 bg-background rounded-full transition-transform duration-100 translate-x-0.5 will-change-transform data-[state=checked]:translate-x-[22px]" />
                    </Switch.Root>
                  </div>
                );
              })}
            </div>
            
            {selectedModels.length === 0 && (
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground">
                  Select at least one model to continue
                </p>
              </div>
            )}
          </div>
        </Tabs.Content>

        <Tabs.Content value="params" className="p-4">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">Model Parameters</h3>
              <button
                onClick={() => dispatch(updateModelParams({
                  temperature: 0.7,
                  maxTokens: 1000,
                  topP: 1.0,
                  seed: undefined,
                }))}
                className="text-xs text-primary hover:text-primary/80"
              >
                Reset to defaults
              </button>
            </div>

            {/* Temperature */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground">
                  Temperature
                </label>
                <span className="text-xs text-muted-foreground font-mono">
                  {modelParams.temperature}
                </span>
              </div>
              <Slider.Root
                value={[modelParams.temperature ?? 0.7]}
                onValueChange={([value]: number[]) => handleParamChange('temperature', value)}
                max={2}
                min={0}
                step={0.1}
                className="relative flex items-center select-none touch-none w-full h-5"
              >
                <Slider.Track className="bg-input relative grow rounded-full h-1">
                  <Slider.Range className="absolute bg-primary rounded-full h-full" />
                </Slider.Track>
                <Slider.Thumb className="block w-4 h-4 bg-background border-2 border-primary rounded-full hover:bg-accent focus:outline-none focus:shadow-[0_0_0_5px] focus:shadow-primary/20" />
              </Slider.Root>
              <p className="text-xs text-muted-foreground">
                Higher values make output more random
              </p>
            </div>

            {/* Max Tokens */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground">
                  Max Tokens
                </label>
                <span className="text-xs text-muted-foreground font-mono">
                  {modelParams.maxTokens}
                </span>
              </div>
              <Slider.Root
                value={[modelParams.maxTokens ?? 1000]}
                onValueChange={([value]: number[]) => handleParamChange('maxTokens', value)}
                max={4000}
                min={1}
                step={100}
                className="relative flex items-center select-none touch-none w-full h-5"
              >
                <Slider.Track className="bg-input relative grow rounded-full h-1">
                  <Slider.Range className="absolute bg-primary rounded-full h-full" />
                </Slider.Track>
                <Slider.Thumb className="block w-4 h-4 bg-background border-2 border-primary rounded-full hover:bg-accent focus:outline-none focus:shadow-[0_0_0_5px] focus:shadow-primary/20" />
              </Slider.Root>
              <p className="text-xs text-muted-foreground">
                Maximum length of the response
              </p>
            </div>

            {/* Top P */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-foreground">
                  Top P
                </label>
                <span className="text-xs text-muted-foreground font-mono">
                  {modelParams.topP}
                </span>
              </div>
              <Slider.Root
                value={[modelParams.topP ?? 1.0]}
                onValueChange={([value]: number[]) => handleParamChange('topP', value)}
                max={1}
                min={0}
                step={0.1}
                className="relative flex items-center select-none touch-none w-full h-5"
              >
                <Slider.Track className="bg-input relative grow rounded-full h-1">
                  <Slider.Range className="absolute bg-primary rounded-full h-full" />
                </Slider.Track>
                <Slider.Thumb className="block w-4 h-4 bg-background border-2 border-primary rounded-full hover:bg-accent focus:outline-none focus:shadow-[0_0_0_5px] focus:shadow-primary/20" />
              </Slider.Root>
              <p className="text-xs text-muted-foreground">
                Nucleus sampling parameter
              </p>
            </div>

            {/* Seed */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Seed (Optional)
              </label>
              <input
                type="number"
                value={modelParams.seed ?? ''}
                onChange={(e) => {
                  const value = e.target.value;
                  handleParamChange('seed', value ? parseInt(value) : undefined);
                }}
                placeholder="Random seed for reproducible results"
                className="w-full px-3 py-2 text-sm bg-background border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
              />
              <p className="text-xs text-muted-foreground">
                For reproducible results across runs
              </p>
            </div>
          </div>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}