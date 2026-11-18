import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useCatalogLoader, type Lang } from './api/valorant';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LegalFooter } from './components/LegalFooter';
import { ToastProvider } from './components/Toast';
import { TopBar } from './components/TopBar';
import { AgentsPage } from './pages/agents/AgentsPage';
import { CollectionPage } from './pages/collection/CollectionPage';
import { WeaponPage } from './pages/collection/WeaponPage';
import { SettingsPage } from './pages/settings/SettingsPage';
import { MapsPage } from './pages/maps/MapsPage';
import { SharedPage } from './pages/shared/SharedPage';
import { CatalogProvider } from './store/CatalogContext';
import { LoadoutProvider } from './store/loadouts';
import { TourProvider } from './tour/TourProvider';
import i18n, { readLang, saveLang } from './i18n';

export default function App() {
  const [lang, setLang] = useState<Lang>(readLang);
  const [catalog, retry] = useCatalogLoader(lang);
  const { t } = useTranslation();
  const dataLang = catalog.data?.lang;

  useEffect(() => saveLang(lang), [lang]);

  // switch UI strings together with the game data, so labels and API text never mix languages
  useEffect(() => {
    if (!dataLang) return;
    void i18n.changeLanguage(dataLang);
    document.documentElement.lang = dataLang;
    document.title = `Loadout Builder · ${i18n.t('common.appTitle')}`;
  }, [dataLang]);

  // first load only: once a catalog exists, language switches swap data in place
  if (!catalog.data) {
    if (catalog.error) {
      return (
        <div className="boot">
          <div className="eyebrow">{t('boot.failed')}</div>
          <div className="display">{t('boot.noSignal')}</div>
          <p style={{ color: 'var(--muted)', margin: 0 }}>{catalog.error}</p>
          <button className="btn" onClick={retry}>{t('common.retry')}</button>
        </div>
      );
    }
    return (
      <div className="boot">
        <div className="eyebrow">{t('boot.connecting')}</div>
        <div className="display">{t('boot.loading')}</div>
        <div className="boot-bar"><i /></div>
      </div>
    );
  }

  return (
    <ToastProvider>
      <LoadoutProvider>
        <CatalogProvider data={catalog.data}>
          <HashRouter>
            <TourProvider>
            <div className="app">
              <div className="vignette" />
              <TopBar lang={lang} setLang={setLang} />
              {catalog.loading && <div className="data-sync" role="progressbar" aria-label={t('boot.langLoading')} />}
              {catalog.error && (
                <div className="data-error" role="alert">
                  <span>{t('boot.langFailed', { lang: t(`lang.${lang}`) })}</span>
                  <button className="btn sm" onClick={retry}>{t('common.retry')}</button>
                </div>
              )}
              <ErrorBoundary>
                <Routes>
                  <Route path="/" element={<CollectionPage />} />
                  <Route path="/arma/:weaponId" element={<WeaponPage />} />
                  <Route path="/agentes" element={<AgentsPage />} />
                  <Route path="/agentes/:agentId" element={<AgentsPage />} />
                  <Route path="/mapas" element={<MapsPage />} />
                  <Route path="/mapas/:mapId" element={<MapsPage />} />
                  <Route path="/configuracoes" element={<SettingsPage />} />
                  <Route path="/compartilhar/:data" element={<SharedPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </ErrorBoundary>
              <LegalFooter />
            </div>
            </TourProvider>
          </HashRouter>
        </CatalogProvider>
      </LoadoutProvider>
    </ToastProvider>
  );
}
