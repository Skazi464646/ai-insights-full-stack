declare global {
  namespace JSX {
    interface IntrinsicElements {
      'prompt-editor': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        models?: string;
        params?: string;
        ref?: React.Ref<HTMLElement>;
      };
      'model-response-card': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        model?: string;
        provider?: string;
        content?: string;
        isStreaming?: boolean;
        error?: boolean;
        errorMessage?: string;
        metrics?: string;
        ref?: React.Ref<HTMLElement>;
      };
      'simple-test': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        message?: string;
      };
    }
  }
}

export {};