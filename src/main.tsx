import { StrictMode, Component, ErrorInfo, ReactNode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { I18nProvider } from './i18n.tsx';
import { registerSW } from 'virtual:pwa-register';

registerSW({ immediate: true });
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Login } from './pages/auth/Login';

const App = lazy(() => import('./App.tsx'));

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in React tree:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-950 text-white p-6 text-center">
          <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 rounded-3xl p-8 shadow-2xl">
            <div className="w-14 h-14 bg-primary-500/10 border border-primary-500/20 text-primary-400 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
              SCF
            </div>
            <h2 className="text-xl font-bold mb-2 text-[#686A6C] dark:text-[#686A6C]">Comptabilité SCF Algérie</h2>
            <p className="text-sm text-zinc-400 mb-6">
              Une erreur inattendue est survenue lors de l'affichage.
            </p>
            <button
              onClick={() => {
                localStorage.clear();
                window.location.reload();
              }}
              className="w-full py-3 px-4 bg-primary-600 hover:bg-primary-500 text-white font-bold rounded-xl transition cursor-pointer text-sm shadow-lg shadow-primary-900/30"
            >
              Recharger l'application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function RootComponent() {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-950 text-zinc-300">
        <div className="w-10 h-10 border-3 border-primary-500 border-t-transparent rounded-full animate-spin mb-4" />
        <span className="text-sm font-medium">Chargement de l'application...</span>
      </div>
    );
  }
  
  if (!user) {
    return <Login />;
  }
  
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-950 text-zinc-300">
          <div className="w-10 h-10 border-3 border-primary-500 border-t-transparent rounded-full animate-spin mb-4" />
          <span className="text-sm font-medium">Chargement du tableau de bord...</span>
        </div>
      }
    >
      <App />
    </Suspense>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <AuthProvider>
        <I18nProvider>
          <RootComponent />
        </I18nProvider>
      </AuthProvider>
    </ErrorBoundary>
  </StrictMode>,
);
