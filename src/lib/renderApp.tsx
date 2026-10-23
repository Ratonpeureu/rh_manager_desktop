import { ReactNode, StrictMode, Component, ErrorInfo } from 'react';
import { createRoot } from 'react-dom/client';

interface RenderAppOptions {
  routesElement: ReactNode;
  errorHandler?: (error: Error) => void;
  loadingElement?: ReactNode;
  favicon?: string;
}

// Error Boundary pour intercepter les erreurs React
class GlobalErrorBoundary extends Component<
  { children: ReactNode; onError?: (error: Error) => void; fallback?: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[GlobalErrorBoundary]', error, info);
    this.props.onError?.(error);
    // Reset après notification pour permettre à l'app de continuer
    setTimeout(() => this.setState({ hasError: false }), 100);
  }

  render() {
    if (this.state.hasError && this.props.fallback) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function setFavicon(href: string) {
  let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.href = href;
}

export function renderApp(options: RenderAppOptions) {
  const { routesElement, errorHandler, loadingElement, favicon } = options;

  if (favicon) {
    setFavicon(favicon);
  }

  // Erreurs JS globales non capturées
  window.addEventListener('error', (event) => {
    errorHandler?.(event.error ?? new Error(event.message));
  });

  // Promesses rejetées non capturées
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const error =
      reason instanceof Error
        ? reason
        : new Error(typeof reason === 'string' ? reason : 'Erreur inconnue');
    errorHandler?.(error);
  });

  const container = document.getElementById('root');
  if (!container) {
    throw new Error('Élément #root introuvable dans index.html');
  }

  const root = createRoot(container);

  root.render(
    <StrictMode>
      <GlobalErrorBoundary onError={errorHandler} fallback={loadingElement}>
        {routesElement}
      </GlobalErrorBoundary>
    </StrictMode>
  );
}