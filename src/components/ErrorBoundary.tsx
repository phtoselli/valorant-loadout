import { Component, type ErrorInfo, type ReactNode } from 'react';
import i18n from '../i18n';

interface State {
  error: Error | null;
}

/**
 * Catches render errors (e.g. an unexpected shape from the API) so a bad screen shows a way
 * back instead of a blank page. Saved inventories live in localStorage and are not touched.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Erro de renderização', error, info.componentStack);
  }

  private goHome = () => {
    window.location.hash = '#/';
    this.setState({ error: null });
  };

  render() {
    if (!this.state.error) return this.props.children;
    const t = i18n.t.bind(i18n);
    return (
      <div className="boot" role="alert">
        <div className="eyebrow">{t('errors.eyebrow')}</div>
        <div className="display">{t('errors.title')}</div>
        <p style={{ color: 'var(--muted)', margin: 0, maxWidth: 520, textAlign: 'center' }}>{t('errors.body')}</p>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn" onClick={this.goHome}>{t('errors.home')}</button>
          <button className="btn ghost" onClick={() => window.location.reload()}>{t('errors.reload')}</button>
        </div>
      </div>
    );
  }
}
