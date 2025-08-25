import { configureStore } from '@reduxjs/toolkit';
import chatReducer from './slices/chatSlice';
import modelsReducer from './slices/modelsSlice';
import workspaceReducer from './slices/workspaceSlice';

export const store = configureStore({
  reducer: {
    chat: chatReducer,
    models: modelsReducer,
    workspace: workspaceReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;