import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { I18nProvider } from './i18n.tsx';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Login } from './pages/auth/Login';

// Safe global wrappers for robust handling of rate limit (Rate exceeded) text responses
try {
  const originalFetch = window.fetch;
  if (originalFetch && !((originalFetch as any).__wrapped)) {
    const newFetch = async function (...args: any[]) {
      const response = await (originalFetch as any)(...args);
      const contentType = response.headers.get('content-type');
      
      // If the response is not a valid JSON success, or might contain a rate limit text
      if (!contentType || !contentType.includes('application/json') || response.status >= 400) {
        const cloned = response.clone();
        try {
          const text = await cloned.text();
          if (text && (text.includes("Rate exceeded") || text.includes("exceeded") || text.includes("Limit") || text.includes("Too Many Requests"))) {
            const mockBody = JSON.stringify({
              success: false,
              error: "Limite de requêtes dépassée (Rate exceeded). Veuillez patienter quelques instants."
            });
            return new Response(mockBody, {
              status: response.status >= 400 ? response.status : 429,
              statusText: response.statusText || "Too Many Requests",
              headers: {
                'Content-Type': 'application/json'
              }
            });
          }
        } catch (_) {}
      }
      return response;
    };
    (newFetch as any).__wrapped = true;

    const desc = Object.getOwnPropertyDescriptor(window, 'fetch');
    if (!desc || desc.writable) {
      window.fetch = newFetch;
    } else if (desc.configurable) {
      Object.defineProperty(window, 'fetch', {
        value: newFetch,
        writable: true,
        configurable: true,
        enumerable: true
      });
    }
  }
} catch (e) {
  console.warn("Could not wrap window.fetch safely:", e);
}

try {
  const originalJson = Response.prototype.json;
  if (originalJson && !((originalJson as any).__wrapped)) {
    const newJson = async function (this: Response) {
      // Always clone the response first so we have an unconsumed stream in case originalJson throws
      const cloned = this.clone();
      try {
        return await originalJson.call(this);
      } catch (err) {
        try {
          const text = await cloned.text();
          if (text && (text.includes("Rate exceeded") || text.includes("exceeded") || text.includes("Limit") || text.includes("Too Many Requests") || text.includes("rate_limit"))) {
            return {
              success: false,
              error: "Limite de requêtes dépassée (Rate exceeded). Veuillez patienter quelques instants."
            };
          }
          if (err instanceof SyntaxError && text.startsWith('<')) {
            console.warn("Intercepted proxy HTML response globally:", text.substring(0, 50));
            return { success: false, error: "Proxy HTML intercepted" };
          }
        } catch (_) {}
        throw err;
      }
    };
    (newJson as any).__wrapped = true;

    const desc = Object.getOwnPropertyDescriptor(Response.prototype, 'json');
    if (!desc || desc.writable) {
      Response.prototype.json = newJson;
    } else if (desc.configurable) {
      Object.defineProperty(Response.prototype, 'json', {
        value: newJson,
        writable: true,
        configurable: true,
        enumerable: true
      });
    }
  }
} catch (e) {
  console.warn("Could not wrap Response.prototype.json safely:", e);
}

function RootComponent() {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50">Chargement...</div>;
  }
  
  if (!user) {
    return <Login />;
  }
  
  return <App />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <I18nProvider>
        <RootComponent />
      </I18nProvider>
    </AuthProvider>
  </StrictMode>,
);
