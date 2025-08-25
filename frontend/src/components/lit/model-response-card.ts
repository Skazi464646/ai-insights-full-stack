import { LitElement, html, css } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';

export interface ModelMetrics {
  tokens: number;
  latency: number;
  cost?: number;
  tps?: number;
}

@customElement('model-response-card')
export class ModelResponseCard extends LitElement {
  @property({ type: String }) model!: string;
  @property({ type: String }) provider!: string;
  @property({ type: String }) content!: string;
  @property({ type: Boolean }) isStreaming!: boolean;
  @property({ type: Boolean }) error!: boolean;
  @property({ type: String }) errorMessage!: string;
  @property({ type: String }) metrics!: string;

  @state() private _displayedContent = '';
  @state() private _isTyping = false;

  constructor() {
    super();
    this.model = '';
    this.provider = '';
    this.content = '';
    this.isStreaming = false;
    this.error = false;
    this.errorMessage = '';
    this.metrics = JSON.stringify({
      tokens: 0,
      latency: 0,
    });
  }
  
  private get parsedMetrics(): ModelMetrics {
    try {
      return JSON.parse(this.metrics);
    } catch {
      return { tokens: 0, latency: 0 };
    }
  }

  static get properties() {
    return {
      model: { type: String },
      provider: { type: String },
      content: { type: String },
      isStreaming: { type: Boolean },
      error: { type: Boolean },
      errorMessage: { type: String },
      metrics: { type: String }
    };
  }

  static styles = css`
    :host {
      display: block;
      border: 1px solid hsl(var(--border));
      border-radius: var(--radius);
      background: hsl(var(--card));
      overflow: hidden;
      position: relative;
    }

    :host([error]) {
      border-color: hsl(var(--destructive));
    }

    .card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.75rem 1rem;
      border-bottom: 1px solid hsl(var(--border));
      background: hsl(var(--muted));
    }

    .model-info {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .model-name {
      font-weight: 600;
      color: hsl(var(--foreground));
    }

    .provider-badge {
      padding: 0.125rem 0.5rem;
      border-radius: calc(var(--radius) - 4px);
      font-size: 0.75rem;
      font-weight: 500;
      text-transform: uppercase;
    }

    .provider-openai {
      background: #10a37f;
      color: white;
    }

    .provider-cohere {
      background: #d4a574;
      color: white;
    }

    .provider-huggingface {
      background: #ff9d00;
      color: white;
    }

    .streaming-indicator {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .pulse-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: hsl(var(--primary));
      animation: pulse 1.5s infinite;
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.3; }
    }

    .status-text {
      font-size: 0.75rem;
      color: hsl(var(--muted-foreground));
    }

    .card-content {
      padding: 1rem;
      min-height: 120px;
      position: relative;
    }

    .response-text {
      line-height: 1.6;
      color: hsl(var(--foreground));
      white-space: pre-wrap;
      word-wrap: break-word;
      margin-bottom: 1rem;
    }

    .response-text:empty::before {
      content: "Waiting for response...";
      color: hsl(var(--muted-foreground));
      font-style: italic;
    }

    .typing-indicator {
      position: absolute;
      right: 1rem;
      bottom: 1rem;
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
    }

    .typing-dot {
      width: 4px;
      height: 4px;
      border-radius: 50%;
      background: hsl(var(--primary));
      animation: typing 1.4s infinite;
    }

    .typing-dot:nth-child(2) { animation-delay: 0.2s; }
    .typing-dot:nth-child(3) { animation-delay: 0.4s; }

    @keyframes typing {
      0%, 60%, 100% { 
        transform: translateY(0); 
        opacity: 0.3; 
      }
      30% { 
        transform: translateY(-10px); 
        opacity: 1; 
      }
    }

    .error-content {
      color: hsl(var(--destructive));
      background: hsl(var(--destructive) / 0.1);
      padding: 0.75rem;
      border-radius: calc(var(--radius) - 2px);
      border: 1px solid hsl(var(--destructive) / 0.2);
    }

    .error-title {
      font-weight: 600;
      margin-bottom: 0.25rem;
    }

    .metrics {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.5rem 1rem;
      background: hsl(var(--muted) / 0.5);
      border-top: 1px solid hsl(var(--border));
      font-size: 0.75rem;
      color: hsl(var(--muted-foreground));
    }

    .metrics-group {
      display: flex;
      gap: 1rem;
    }

    .metric {
      display: flex;
      align-items: center;
      gap: 0.25rem;
    }

    .metric-value {
      font-weight: 600;
      color: hsl(var(--foreground));
    }

    .copy-button {
      background: none;
      border: 1px solid hsl(var(--border));
      color: hsl(var(--muted-foreground));
      padding: 0.25rem 0.5rem;
      border-radius: calc(var(--radius) - 2px);
      cursor: pointer;
      font-size: 0.75rem;
      transition: all 0.2s ease;
    }

    .copy-button:hover {
      background: hsl(var(--accent));
      color: hsl(var(--accent-foreground));
    }

    @media (max-width: 768px) {
      .card-header {
        flex-direction: column;
        gap: 0.5rem;
        align-items: stretch;
      }

      .metrics {
        flex-direction: column;
        gap: 0.5rem;
        align-items: stretch;
      }

      .metrics-group {
        justify-content: space-between;
      }
    }
  `;

  render() {
    if (this.error) {
      return html`
        <div class="card-header">
          <div class="model-info">
            <span class="model-name">${this.model}</span>
            <span class="provider-badge provider-${this.provider}">
              ${this.provider}
            </span>
          </div>
        </div>
        <div class="card-content">
          <div class="error-content">
            <div class="error-title">Error</div>
            <div>${this.errorMessage || 'Failed to generate response'}</div>
          </div>
        </div>
      `;
    }

    return html`
      <div class="card-header">
        <div class="model-info">
          <span class="model-name">${this.model}</span>
          <span class="provider-badge provider-${this.provider}">
            ${this.provider}
          </span>
        </div>
        <div class="streaming-indicator">
          ${this.isStreaming ? html`
            <div class="pulse-dot"></div>
            <span class="status-text">Streaming...</span>
          ` : html`
            <span class="status-text">Complete</span>
          `}
        </div>
      </div>
      
      <div class="card-content">
        <div class="response-text" aria-live="polite" aria-atomic="false">
          ${this.content}
        </div>
        
        ${this.isStreaming && this._isTyping ? html`
          <div class="typing-indicator" aria-hidden="true">
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
          </div>
        ` : ''}
      </div>
      
      <div class="metrics">
        <div class="metrics-group">
          <div class="metric">
            <span>Tokens:</span>
            <span class="metric-value">${this.parsedMetrics.tokens}</span>
          </div>
          <div class="metric">
            <span>Latency:</span>
            <span class="metric-value">${this.parsedMetrics.latency}ms</span>
          </div>
          ${this.parsedMetrics.tps ? html`
            <div class="metric">
              <span>TPS:</span>
              <span class="metric-value">${this.parsedMetrics.tps.toFixed(1)}</span>
            </div>
          ` : ''}
          ${this.parsedMetrics.cost ? html`
            <div class="metric">
              <span>Cost:</span>
              <span class="metric-value">$${this.parsedMetrics.cost.toFixed(4)}</span>
            </div>
          ` : ''}
        </div>
        
        ${this.content ? html`
          <button class="copy-button" @click=${this._copyToClipboard}>
            Copy
          </button>
        ` : ''}
      </div>
    `;
  }

  updated(changedProperties: Map<string | number | symbol, unknown>) {
    if (changedProperties.has('content') && this.content !== this._displayedContent) {
      if (this.isStreaming) {
        this._animateContent();
      } else {
        this._displayedContent = this.content;
      }
    }

    if (changedProperties.has('isStreaming')) {
      if (!this.isStreaming) {
        this._isTyping = false;
      }
    }
  }

  private _animateContent() {
    // Simple content update - in a real implementation, you might want
    // to animate character by character for a true typewriter effect
    this._displayedContent = this.content;
    this._isTyping = this.isStreaming && this.content.length > 0;
    
    // Stop typing indicator after a brief delay if streaming
    if (this._isTyping) {
      setTimeout(() => {
        this._isTyping = false;
      }, 1000);
    }
  }

  private async _copyToClipboard() {
    try {
      await navigator.clipboard.writeText(this.content);
      
      // Show temporary feedback
      const button = this.shadowRoot?.querySelector('.copy-button');
      if (button) {
        const originalText = button.textContent;
        button.textContent = 'Copied!';
        setTimeout(() => {
          button.textContent = originalText;
        }, 2000);
      }
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  }

  // Public method to update streaming content
  updateContent(newContent: string, metrics?: Partial<ModelMetrics>) {
    this.content = newContent;
    if (metrics) {
      const currentMetrics = this.parsedMetrics;
      this.metrics = JSON.stringify({ ...currentMetrics, ...metrics });
    }
    this.requestUpdate();
  }

  // Public method to mark as complete
  complete(finalMetrics?: Partial<ModelMetrics>) {
    this.isStreaming = false;
    if (finalMetrics) {
      const currentMetrics = this.parsedMetrics;
      this.metrics = JSON.stringify({ ...currentMetrics, ...finalMetrics });
    }
    this.requestUpdate();
  }

  // Public method to show error
  showError(message: string) {
    this.error = true;
    this.errorMessage = message;
    this.isStreaming = false;
    this.requestUpdate();
  }
}


if (customElements.get('model-response-card') === undefined) {
  customElements.define('model-response-card', ModelResponseCard);
} 