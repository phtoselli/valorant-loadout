import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './i18n';
// fonts are bundled with the app (no request to Google Fonts, so visitors' IPs stay off third parties)
import '@fontsource/anton/400.css';
import '@fontsource/barlow-condensed/400.css';
import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow/400.css';
import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import './styles/global.css';
import './styles/components.css';
import './styles/collection.css';
import './styles/weapon.css';
import './styles/agents.css';
import './styles/maps.css';
import './styles/settings.css';
import './styles/tour.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
