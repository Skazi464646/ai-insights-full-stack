'use client';

import { useState } from 'react';
import * as Switch from '@radix-ui/react-switch';
import * as Tabs from '@radix-ui/react-tabs';
import * as Slider from '@radix-ui/react-slider';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { toggleModel, updateModelParams, setSelectedModels } from '@/store/slices/modelsSlice';

interface ModelSwitcherProps {
  className?: string;
}

export function ModelSwitcher({ className }: ModelSwitcherProps) {
  const dispatch = useAppDispatch();
  const { availableModels, selectedModels, modelParams } = useAppSelector(state => state.models);
  const [activeTab, setActiveTab] = useState('models');
  const [isMultiSelect, setIsMultiSelect] = useState(true);

  // Filter to show only working models (OpenAI and Cohere are typically working)
  const workingModels = availableModels.filter(model => 
    model.provider === 'openai' || model.provider === 'cohere'
  );

  // Handle switching from multi to single select - keep only the first selected model
  const handleMultiSelectToggle = (newValue: boolean) => {
    setIsMultiSelect(newValue);
    if (!newValue && selectedModels.length > 1) {
      // Switch to single select mode - keep only the first selected model
      dispatch(setSelectedModels([selectedModels[0]]));
    }
  };

  const handleModelToggle = (modelId: string) => {
    console.log('Toggling model:', modelId, 'Current selected:', selectedModels, 'Multi-select:', isMultiSelect);
    
    if (isMultiSelect) {
      // Multi-select mode: use existing toggle behavior
      dispatch(toggleModel(modelId));
    } else {
      // Single-select mode: only allow one model at a time
      if (selectedModels.includes(modelId)) {
        // If clicking the selected model, deselect it
        dispatch(setSelectedModels([]));
      } else {
        // Select only this model
        dispatch(setSelectedModels([modelId]));
      }
    }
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
                {selectedModels.length} of {workingModels.length} selected
              </span>
            </div>
            
            {/* Multi-select toggle */}
            <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-foreground">
                  {isMultiSelect ? 'Multi-Select' : 'Single-Select'}
                </span>
                <span className="text-xs text-muted-foreground">
                  {isMultiSelect ? 'Compare multiple models' : 'Focus on one model'}
                </span>
              </div>
              <Switch.Root
                checked={isMultiSelect}
                onCheckedChange={handleMultiSelectToggle}
                className={`w-11 h-6 rounded-full relative outline-none cursor-pointer transition-colors duration-200 ${
                  isMultiSelect ? 'bg-primary' : 'bg-input hover:bg-input/80'
                }`}
              >
                <Switch.Thumb className={`block w-5 h-5 rounded-full transition-all duration-200 translate-x-0.5 will-change-transform ${
                  isMultiSelect 
                    ? 'translate-x-[22px] bg-primary-foreground shadow-sm' 
                    : 'bg-background'
                }`} />
              </Switch.Root>
            </div>
            
            <div className="space-y-3">
              {workingModels.map((model) => {
                const isSelected = selectedModels.includes(model.id);
                return (
                  <div
                    key={model.id}
                    className={`flex items-center justify-between p-3 rounded-lg border transition-all duration-200 ${
                      isSelected 
                        ? 'bg-gradient-to-r from-amber-50/50 to-yellow-50/50 dark:from-amber-950/20 dark:to-yellow-950/20 border-amber-400 shadow-lg shadow-amber-200/50 dark:shadow-amber-900/30 ring-1 ring-amber-300/30' 
                        : 'bg-background border-border hover:bg-accent hover:border-amber-300/40'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <span className="text-lg">{getProviderIcon(model.provider)}</span>
                        {isSelected && (
                          <div className="absolute -top-1 -right-1 w-3 h-3 bg-gradient-to-r from-amber-400 to-yellow-500 rounded-full flex items-center justify-center shadow-sm">
                            <span className="text-[8px] text-white font-bold">✓</span>
                          </div>
                        )}
                      </div>
                      <div>
                        <div className={`text-sm font-medium ${isSelected ? 'text-amber-700 dark:text-amber-400' : 'text-foreground'}`}>
                          {model.name}
                          {!isMultiSelect && isSelected && (
                            <span className="ml-2 text-xs text-amber-600 dark:text-amber-400">● Active</span>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground capitalize flex items-center gap-1">
                          {model.provider} • {model.type}
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300">
                            ✓ Working
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <Switch.Root
                      checked={isSelected}
                      onCheckedChange={() => handleModelToggle(model.id)}
                      className={`w-11 h-6 rounded-full relative outline-none cursor-pointer transition-colors duration-200 ${
                        isSelected ? 'bg-primary' : 'bg-input hover:bg-input/80'
                      }`}
                    >
                      <Switch.Thumb className={`block w-5 h-5 rounded-full transition-all duration-200 translate-x-0.5 will-change-transform ${
                        isSelected 
                          ? 'translate-x-[22px] bg-primary-foreground shadow-sm' 
                          : 'bg-background'
                      }`} />
                    </Switch.Root>
                  </div>
                );
              })}
            </div>
            
            {selectedModels.length === 0 && (
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground">
                  {isMultiSelect 
                    ? 'Select one or more models to compare' 
                    : 'Select a model to continue'
                  }
                </p>
              </div>
            )}
            
            {!isMultiSelect && selectedModels.length > 1 && (
              <div className="p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
                <p className="text-xs text-amber-800 dark:text-amber-200">
                  ⚠️ Single-select mode: Only the last selected model will be used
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