import { LitElement, html, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';

@customElement('simple-test')
export class SimpleTest extends LitElement {
  @property({ type: String }) message!: string;

  constructor() {
    super();
    this.message = 'Hello from Lit!';
  }

  static styles = css`
    :host {
      display: block;
      padding: 1rem;
      background: #f0f0f0;
      border: 2px solid #333;
      border-radius: 8px;
      margin: 1rem 0;
    }
  `;

  render() {
    return html`
      <h2>Simple Lit Component Test</h2>
      <p>${this.message}</p>
    `;
  }
}