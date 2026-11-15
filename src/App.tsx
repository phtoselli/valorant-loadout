import { useEffect, useState } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useCatalogLoader, type Lang } from './api/valorant';
import { ToastProvider } from './components/Toast';
import { TopBar } from './components/TopBar';
import { AgentsPage } from './pages/agents/AgentsPage';
import { CollectionPage } from './pages/collection/CollectionPage';
import { WeaponPage } from './pages/collection/WeaponPage';
import { CatalogProvider } from './store/CatalogContext';
import { LoadoutProvider } from './store/loadouts';

const LANG_KEY = 'vlb:lang';
const LANGS: Lang[] = ['pt-BR', 'en-US', 'es-ES'];

function readLang(): Lang {
  try {
    const v = localStorage.getItem(LANG_KEY) as Lang | null;
    if (v && LANGS.includes(v)) return v;
  } catch {
    /* ignore */
  }
  return 'pt-BR';
}

export default function App() {
  const [lang, setLang] = useState<Lang>(readLang);
  const [catalog, retry] = useCatalogLoader(lang);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      /* ignore */
    }
    document.documentElement.lang = lang;
  }, [lang]);

  if (catalog.status === 'loading') {
    return (
      <div className="boot">
        <div className="eyebrow">Conectando à API</div>
        <div className="display">Carregando arsenal</div>
        <div className="boot-bar"><i /></div>
      </div>
    );
  }

  if (catalog.status === 'error') {
    return (
      <div className="boot">
        <div className="eyebrow">Falha de conexão</div>
        <div className="display">Sem sinal</div>
        <p style={{ color: 'var(--muted)', margin: 0 }}>{catalog.error}</p>
        <button className="btn" onClick={retry}>Tentar de novo</button>
      </div>
    );
  }

  return (
    <ToastProvider>
      <LoadoutProvider>
        <CatalogProvider data={catalog.data}>
          <HashRouter>
            <div className="app">
              <div className="vignette" />
              <TopBar lang={lang} setLang={setLang} />
              <Routes>
                <Route path="/" element={<CollectionPage />} />
                <Route path="/arma/:weaponId" element={<WeaponPage />} />
                <Route path="/agentes" element={<AgentsPage />} />
                <Route path="/agentes/:agentId" element={<AgentsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
          </HashRouter>
        </CatalogProvider>
      </LoadoutProvider>
    </ToastProvider>
  );
}
