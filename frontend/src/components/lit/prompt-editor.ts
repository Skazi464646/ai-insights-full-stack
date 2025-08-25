import { LitElement, html, css, PropertyValues } from 'lit';
import { customElement, property, state, query } from 'lit/decorators.js';

export interface PromptSubmitEvent {
  prompt: string;
  systemPrompt?: string;
  models: string[];
  params: {
    temperature: number;
    maxTokens: number;
    topP: number;
    seed?: number;
  };
}

@customElement('prompt-editor')
export class PromptEditor extends LitElement {
  @property({ type: String }) models!: string;
  @property({ type: String }) params!: string;
  
  @state() private _prompt = '';
  @state() private _systemPrompt = '';
  @state() private _isExpanded = false;
  
  constructor() {
    super();
    this.models = '[]';
    this.params = JSON.stringify({
      temperature: 0.7,
      maxTokens: 1000,
      topP: 1.0,
    });
  }
  
  private get parsedModels(): string[] {
    try {
      return JSON.parse(this.models);
    } catch {
      return [];
    }
  }
  
  private get parsedParams() {
    try {
      return JSON.parse(this.params);
    } catch {
      return { temperature: 0.7, maxTokens: 1000, topP: 1.0 };
    }
  }
  
  @query('#prompt-textarea') promptTextarea!: HTMLTextAreaElement;
  @query('#system-textarea') systemTextarea?: HTMLTextAreaElement;

  static get properties() {
    return {
      models: { type: String },
      params: { type: String }
    };
  }

  static styles = css`
    :host {
      display: block;
      border: 2px solid hsl(var(--border));
      border-radius: var(--radius);
      background: hsl(var(--card));
      overflow: hidden;
    }

    .editor-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.75rem 1rem;
      border-bottom: 1px solid hsl(var(--border));
      background: hsl(var(--muted));
    }

    .header-title {
      font-weight: 600;
      color: hsl(var(--foreground));
    }

    .expand-button {
      background: none;
      border: none;
      color: hsl(var(--muted-foreground));
      cursor: pointer;
      padding: 0.25rem;
      border-radius: calc(var(--radius) - 2px);
      transition: all 0.2s ease;
    }

    .expand-button:hover {
      background: hsl(var(--accent));
      color: hsl(var(--accent-foreground));
    }

    .editor-content {
      padding: 1rem;
    }

    .system-prompt {
      margin-bottom: 1rem;
    }

    .system-prompt label {
      display: block;
      font-size: 0.875rem;
      font-weight: 500;
      color: hsl(var(--foreground));
      margin-bottom: 0.5rem;
    }

    textarea {
      width: 100%;
      border: 1px solid hsl(var(--border));
      border-radius: calc(var(--radius) - 2px);
      padding: 0.75rem;
      background: hsl(var(--background));
      color: hsl(var(--foreground));
      font-family: inherit;
      font-size: 0.875rem;
      line-height: 1.5;
      resize: vertical;
      transition: border-color 0.2s ease;
    }

    textarea:focus {
      outline: none;
      border-color: hsl(var(--ring));
      box-shadow: 0 0 0 2px hsl(var(--ring) / 0.2);
    }

    #system-textarea {
      min-height: 80px;
    }

    #prompt-textarea {
      min-height: 120px;
    }

    .editor-actions {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 1rem;
      padding-top: 1rem;
      border-top: 1px solid hsl(var(--border));
    }

    .model-count {
      font-size: 0.875rem;
      color: hsl(var(--muted-foreground));
    }

    .submit-button {
      background: hsl(var(--primary));
      color: hsl(var(--primary-foreground));
      border: none;
      padding: 0.5rem 1.5rem;
      border-radius: calc(var(--radius) - 2px);
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .submit-button:hover:not(:disabled) {
      background: hsl(var(--primary) / 0.9);
    }

    .submit-button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .hidden {
      display: none;
    }

    @media (max-width: 768px) {
      .editor-content {
        padding: 0.75rem;
      }
      
      .editor-actions {
        flex-direction: column;
        gap: 0.75rem;
        align-items: stretch;
      }
      
      .submit-button {
        width: 100%;
      }
    }
  `;

  render() {
    return html`
      <div class="editor-header">
        <span class="header-title">AI Prompt Editor</span>
        <button 
          class="expand-button" 
          @click=${this._toggleExpanded}
          aria-label="${this._isExpanded ? 'Collapse' : 'Expand'} system prompt"
        >
          ${this._isExpanded ? '▼' : '▶'}
        </button>
      </div>
      
      <div class="editor-content">
        <div class="system-prompt ${this._isExpanded ? '' : 'hidden'}">
          <label for="system-textarea">System Prompt (Optional)</label>
          <textarea
            id="system-textarea"
            placeholder="You are a helpful AI assistant..."
            .value=${this._systemPrompt}
            @input=${this._onSystemPromptChange}
          ></textarea>
        </div>
        
        <div class="user-prompt">
          <textarea
            id="prompt-textarea"
            placeholder="Enter your prompt here... (Shift+Enter for new line, Enter to submit)"
            .value=${this._prompt}
            @input=${this._onPromptChange}
            @keydown=${this._onKeyDown}
            aria-label="User prompt"
          ></textarea>
        </div>
        
        <div class="editor-actions">
          <span class="model-count">
            ${this.parsedModels.length} model${this.parsedModels.length !== 1 ? 's' : ''} selected
          </span>
          <button
            class="submit-button"
            @click=${this._onSubmit}
            ?disabled=${!this._prompt.trim() || this.parsedModels.length === 0}
          >
            Generate Response
          </button>
        </div>
      </div>
    `;
  }

  private _toggleExpanded() {
    this._isExpanded = !this._isExpanded;
  }

  private _onPromptChange(e: Event) {
    this._prompt = (e.target as HTMLTextAreaElement).value;
  }

  private _onSystemPromptChange(e: Event) {
    this._systemPrompt = (e.target as HTMLTextAreaElement).value;
  }

  private _onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      this._onSubmit();
    }
  }

  private _onSubmit() {
    if (!this._prompt.trim() || this.parsedModels.length === 0) return;

    const event = new CustomEvent('prompt-submit', {
      detail: {
        prompt: this._prompt,
        systemPrompt: this._systemPrompt || undefined,
        models: this.parsedModels,
        params: this.parsedParams,
      } as PromptSubmitEvent,
      bubbles: true,
      composed: true,
    });

    this.dispatchEvent(event);
    this._prompt = '';
    this._systemPrompt = '';
  }

  focus() {
    this.promptTextarea?.focus();
  }

  clear() {
    this._prompt = '';
    this._systemPrompt = '';
  }
}


if (customElements.get('prompt-editor') === undefined) {
  customElements.define('prompt-editor', PromptEditor);
} 