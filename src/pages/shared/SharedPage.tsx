import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import type { Weapon } from '../../api/types';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/Toast';
import { chromaLabel, levelItemLabel } from '../../lib/catalog';
import { resolveSlot } from '../../lib/equipped';
import { decodeShare, type SharedLoadout } from '../../lib/share';
import { useCatalog } from '../../store/CatalogContext';
import { MAX_LOADOUTS, useLoadouts, type WeaponSlot } from '../../store/loadouts';
import { LoadoutGrid, VpCost } from '../collection/CollectionPage';
import { IdentityView } from '../collection/IdentityPanel';

type State = { status: 'loading' } | { status: 'error' } | ({ status: 'ready' } & SharedLoadout);

/** Read-only view of an inventory opened from a share link (`#/compartilhar/<data>`). */
export function SharedPage() {
  const { t } = useTranslation();
  const { data = '' } = useParams();
  const catalog = useCatalog();
  const { state, dispatch } = useLoadouts();
  const navigate = useNavigate();
  const toast = useToast();
  const [res, setRes] = useState<State>({ status: 'loading' });
  const [detail, setDetail] = useState<Weapon | null>(null);

  useEffect(() => {
    let alive = true;
    setRes({ status: 'loading' });
    decodeShare(data, catalog).then((r) => alive && setRes(r ? { status: 'ready', ...r } : { status: 'error' }));
    return () => {
      alive = false;
    };
  }, [data, catalog]);

  if (res.status !== 'ready') {
    return (
      <main className="page shared-state">
        {res.status === 'loading' ? (
          <>
            <div className="eyebrow">{t('share.loading')}</div>
            <div className="boot-bar"><i /></div>
          </>
        ) : (
          <>
            <div className="eyebrow">{t('share.eyebrow')}</div>
            <p>{t('share.invalid')}</p>
            <button className="btn" onClick={() => navigate('/')}>{t('share.mine')}</button>
          </>
        )}
      </main>
    );
  }

  const { loadout, missing } = res;
  const custom = Object.keys(loadout.weapons).length;

  const saveCopy = () => {
    if (state.loadouts.length >= MAX_LOADOUTS) return toast(t('errors.limitReached', { max: MAX_LOADOUTS }), true);
    dispatch({ type: 'import', loadouts: [loadout] });
    toast(t('share.saved'));
    navigate('/');
  };

  return (
    <main className="page collection shared">
      <div className="coll-head">
        <div>
          <div className="eyebrow">{t('share.eyebrow')}</div>
          <h1 className="display coll-title">{loadout.name}</h1>
        </div>
        <div className="coll-actions">
          <button className="btn ghost sm" onClick={() => navigate('/')}>{t('share.mine')}</button>
          <button className="btn sm" onClick={saveCopy}>{t('share.saveCopy')}</button>
          <div className="coll-meta">
            <span className="label">{t('share.player')}</span>
            <strong>{loadout.profile.name}<span className="coll-tag">#{loadout.profile.tag}</span></strong>
            <span className="label">
              {t('collection.customized', { custom, total: catalog.weapons.length })}
              <VpCost loadout={loadout} />
            </span>
          </div>
        </div>
      </div>
      <p className="share-note">
        {t('share.viewHint')}
        {missing > 0 && <> {t('share.missing', { count: missing })}</>}
      </p>

      <div className="coll-layout">
        <LoadoutGrid loadout={loadout} onOpen={setDetail} />
        <IdentityView loadout={loadout} />
      </div>

      {detail && <SkinDetail weapon={detail} slot={loadout.weapons[detail.uuid]} onClose={() => setDetail(null)} />}
    </main>
  );
}

/** Skin, variant, level and buddy of one weapon in a shared inventory. */
function SkinDetail({ weapon, slot, onClose }: { weapon: Weapon; slot: WeaponSlot | undefined; onClose: () => void }) {
  const { t } = useTranslation();
  const { buddyById, tierById } = useCatalog();
  const r = resolveSlot(weapon, slot, buddyById);
  const tier = r.skin.contentTierUuid ? tierById.get(r.skin.contentTierUuid) : undefined;
  const ci = Math.max(0, r.skin.chromas.indexOf(r.chroma));
  const li = Math.max(0, r.skin.levels.indexOf(r.level));
  const isDefault = !slot || slot.skinId === weapon.defaultSkinUuid;

  return (
    <Modal title={r.skin.displayName} eyebrow={weapon.displayName} onClose={onClose} width={820}>
      <div className="share-detail">
        <div className="share-render">
          <img src={r.render} alt={r.skin.displayName} />
        </div>
        <dl className="mp-facts">
          <div>
            <dt>{t('share.tier')}</dt>
            <dd>
              {tier ? (<><img className="share-tier" src={tier.displayIcon} alt="" /> {tier.devName}</>) : isDefault ? t('share.defaultSkin') : '—'}
            </dd>
          </div>
          {r.skin.chromas.length > 1 && (
            <div><dt>{t('share.variant')}</dt><dd>{chromaLabel(r.chroma, ci)}</dd></div>
          )}
          {r.skin.levels.length > 1 && (
            <div>
              <dt>{t('share.level')}</dt>
              <dd>{t('share.levelOf', { n: li + 1, total: r.skin.levels.length })} · {levelItemLabel(r.level.levelItem)}</dd>
            </div>
          )}
          <div>
            <dt>{t('share.buddy')}</dt>
            <dd>
              {r.buddy ? (<><img className="share-buddy" src={r.buddy.displayIcon} alt="" /> {r.buddy.displayName}</>) : t('share.none')}
            </dd>
          </div>
        </dl>
      </div>
    </Modal>
  );
}
