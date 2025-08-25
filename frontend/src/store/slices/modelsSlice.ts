import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { AIModel, ModelParams } from '@/types';

interface ModelsState {
  availableModels: AIModel[];
  selectedModels: string[];
  modelParams: ModelParams;
}

const initialState: ModelsState = {
  availableModels: [
    { id: 'gpt-4o', name: 'GPT-4o', provider: 'openai', type: 'chat' },
    { id: 'gpt-4o-mini', name: 'GPT-4o Mini', provider: 'openai', type: 'chat' },
    { id: 'command-r', name: 'Command R', provider: 'cohere', type: 'chat' },
    { id: 'mistral-7b', name: 'Mistral 7B', provider: 'huggingface', type: 'chat' },
  ],
  selectedModels: ['gpt-4o', 'command-r'],
  modelParams: {
    temperature: 0.7,
    maxTokens: 1000,
    topP: 1.0,
    seed: undefined,
  },
};

const modelsSlice = createSlice({
  name: 'models',
  initialState,
  reducers: {
    setSelectedModels: (state, action: PayloadAction<string[]>) => {
      state.selectedModels = action.payload;
    },
    toggleModel: (state, action: PayloadAction<string>) => {
      const modelId = action.payload;
      const index = state.selectedModels.indexOf(modelId);
      if (index > -1) {
        state.selectedModels.splice(index, 1);
      } else {
        state.selectedModels.push(modelId);
      }
    },
    updateModelParams: (state, action: PayloadAction<Partial<ModelParams>>) => {
      state.modelParams = { ...state.modelParams, ...action.payload };
    },
    setAvailableModels: (state, action: PayloadAction<AIModel[]>) => {
      state.availableModels = action.payload;
    },
  },
});

export const { setSelectedModels, toggleModel, updateModelParams, setAvailableModels } = modelsSlice.actions;
export default modelsSlice.reducer;