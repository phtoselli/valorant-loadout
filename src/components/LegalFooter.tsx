import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from './Modal';

const CREATOR = 'Pedro Toselli';
const CREATOR_URL = 'https://links.pedrotoselli.com';

/**
 * One-line footer so the desktop layout still fits the viewport; the full fan-content notice
 * (required by Riot's fan-project policy) opens in a modal.
 */
export function LegalFooter() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <footer className="legal">
      <span>
        {t('legal.short')}{' '}
        <a href="https://valorant-api.com" target="_blank" rel="noreferrer">valorant-api.com</a>
      </span>
      <button className="legal-more" onClick={() => setOpen(true)}>{t('legal.more')}</button>
      <span className="legal-credit">
        {t('legal.credit')}{' '}
        <a href={CREATOR_URL} target="_blank" rel="noopener noreferrer">{CREATOR}</a>
      </span>
      {open && (
        <Modal title={t('legal.more')} eyebrow="Loadout Builder" onClose={() => setOpen(false)} width={620}>
          <p className="legal-full">{t('legal.full')}</p>
          <p className="legal-full">{t('legal.data')}</p>
        </Modal>
      )}
    </footer>
  );
}
