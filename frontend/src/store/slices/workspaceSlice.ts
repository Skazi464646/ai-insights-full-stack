import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Workspace, Conversation } from '@/types';

interface WorkspaceState {
  currentWorkspace: Workspace | null;
  workspaces: Workspace[];
  currentConversation: Conversation | null;
}

const initialState: WorkspaceState = {
  currentWorkspace: null,
  workspaces: [],
  currentConversation: null,
};

const workspaceSlice = createSlice({
  name: 'workspace',
  initialState,
  reducers: {
    setCurrentWorkspace: (state, action: PayloadAction<Workspace>) => {
      state.currentWorkspace = action.payload;
    },
    setWorkspaces: (state, action: PayloadAction<Workspace[]>) => {
      state.workspaces = action.payload;
    },
    addWorkspace: (state, action: PayloadAction<Workspace>) => {
      state.workspaces.push(action.payload);
    },
    setCurrentConversation: (state, action: PayloadAction<Conversation>) => {
      state.currentConversation = action.payload;
    },
    clearCurrentConversation: (state) => {
      state.currentConversation = null;
    },
  },
});

export const { 
  setCurrentWorkspace, 
  setWorkspaces, 
  addWorkspace, 
  setCurrentConversation, 
  clearCurrentConversation 
} = workspaceSlice.actions;
export default workspaceSlice.reducer;