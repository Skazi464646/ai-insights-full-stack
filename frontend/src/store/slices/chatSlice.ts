import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { ChatMessage, StreamChunk } from '@/types';

interface ChatState {
  messages: ChatMessage[];
  currentStreams: Record<string, {
    content: string;
    tokens: number;
    latency: number;
    isStreaming: boolean;
  }>;
  isLoading: boolean;
}

const initialState: ChatState = {
  messages: [],
  currentStreams: {},
  isLoading: false,
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    addMessage: (state, action: PayloadAction<ChatMessage>) => {
      state.messages.push(action.payload);
    },
    updateStreamChunk: (state, action: PayloadAction<StreamChunk & { conversationId: string }>) => {
      const { model, token, cumulativeTokens, elapsedMs, conversationId } = action.payload;
      const streamKey = `${conversationId}::${model}`;
      
      if (!state.currentStreams[streamKey]) {
        state.currentStreams[streamKey] = {
          content: '',
          tokens: 0,
          latency: 0,
          isStreaming: true,
        };
      }
      
      state.currentStreams[streamKey].content += token;
      state.currentStreams[streamKey].tokens = cumulativeTokens;
      state.currentStreams[streamKey].latency = elapsedMs;
    },
    finalizeStream: (state, action: PayloadAction<{ conversationId: string; model: string; message: ChatMessage }>) => {
      const { conversationId, model, message } = action.payload;
      const streamKey = `${conversationId}::${model}`;
      
      if (state.currentStreams[streamKey]) {
        state.currentStreams[streamKey].isStreaming = false;
        state.messages.push(message);
      }
    },
    clearMessages: (state) => {
      state.messages = [];
      state.currentStreams = {};
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
  },
});

export const { addMessage, updateStreamChunk, finalizeStream, clearMessages, setLoading } = chatSlice.actions;
export default chatSlice.reducer;