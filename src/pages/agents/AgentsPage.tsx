import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import type { Ability, Agent } from '../../api/types';
import { IconCheck } from '../../components/Icons';
import { Modal } from '../../components/Modal';
import { RichText } from '../../components/RichText';
import { ABILITY_KEY, hexa, sortAbilities } from '../../lib/catalog';
import i18n from '../../i18n';
import { useCatalog } from '../../store/CatalogContext';
import { tourAttr } from '../../tour/steps';

const abilityLabel = (a: Ability) => (a.slot === 'Passive' ? i18n.t('agents.passive') : ABILITY_KEY[a.slot] ?? '');
const SLOT_KEY: Record<string, string> = {
  Grenade: 'agents.basic',
  Ability1: 'agents.basic',
  Ability2: 'agents.signature',
  Ultimate: 'agents.ultimate',
  Passive: 'agents.passive',
};
const slotName = (slot: string) => (SLOT_KEY[slot] ? i18n.t(SLOT_KEY[slot]) : slot);

export function AgentsPage() {
  const { t } = useTranslation();
  const { agents, agentById } = useCatalog();
  const { agentId } = useParams();
  const navigate = useNavigate();
  const [role, setRole] = useState<string | 'all'>('all');
  const [abilitySlot, setAbilitySlot] = useState<string>('Grenade');
  const [locked, setLocked] = useState(false);
  const [dossier, setDossier] = useState(false);

  const agent = (agentId && agentById.get(agentId)) || agents[0];

  const roles = useMemo(() => {
    const m = new Map<string, NonNullable<Agent['role']>>();
    agents.forEach((a) => a.role && m.set(a.role.uuid, a.role));
    // in-game order: Duelist, Initiator, Controller, Sentinel — by role uuid, language independent
    const order = ['dbe8757e', '1b47567f', '4ee40330', '5fc02f99'];
    return [...m.values()].sort((a, b) => {
      const ia = order.findIndex((o) => a.uuid.startsWith(o));
      const ib = order.findIndex((o) => b.uuid.startsWith(o));
      return (ia < 0 ? 9 : ia) - (ib < 0 ? 9 : ib);
    });
  }, [agents]);

  const visible = role === 'all' ? agents : agents.filter((a) => a.role?.uuid === role);
  const abilities = sortAbilities(agent.abilities);
  const ability = abilities.find((a) => a.slot === abilitySlot) ?? abilities[0];

  useEffect(() => {
    setLocked(false);
    setAbilitySlot('Grenade');
  }, [agent.uuid]);

  const g = agent.backgroundGradientColors ?? [];
  const style = {
    '--g1': hexa(g[0]),
    '--g2': hexa(g[1]),
    '--g3': hexa(g[2]),
    '--g4': hexa(g[3], '#0f192300'),
  } as React.CSSProperties;

  const select = (a: Agent) => navigate(`/agentes/${a.uuid}`, { replace: true });

  return (
    <main className={`page agents ${locked ? 'is-locked' : ''}`} style={style}>
      <div className="ag-bg" />
      {agent.background && <img key={`bg-${agent.uuid}`} className="ag-bg-art" src={agent.background} alt="" />}

      <div className="ag-stage">
        {/* ---- left: name, role, ability keys ---- */}
        <section className="ag-left" key={`l-${agent.uuid}`} {...tourAttr('abilities')}>
          <div className="eyebrow">{t('agents.selectAgent')}</div>
          <h1 className="display ag-name">{agent.displayName}</h1>
          {agent.role && (
            <div className="ag-role">
              <img src={agent.role.displayIcon} alt="" />
              <span>{agent.role.displayName}</span>
            </div>
          )}
          <div className="ag-abilities" role="tablist" aria-label={t('agents.abilities')}>
            {abilities.map((a) => (
              <button
                key={a.slot}
                role="tab"
                aria-selected={a.slot === ability?.slot}
                className={`ag-ab ${a.slot === ability?.slot ? 'on' : ''} ${a.slot === 'Ultimate' ? 'ult' : ''}`}
                onClick={() => setAbilitySlot(a.slot)}
                onMouseEnter={() => setAbilitySlot(a.slot)}
                title={a.displayName}
              >
                <span className="ag-ab-icon">
                  {a.displayIcon ? <img src={a.displayIcon} alt="" /> : <span className="ag-ab-p">P</span>}
                </span>
                <span className="ag-ab-key">{abilityLabel(a)}</span>
              </button>
            ))}
          </div>
          {ability && (
            <div className="ag-ab-detail" key={ability.slot}>
              <div className="label">{slotName(ability.slot)} · {abilityLabel(ability)}</div>
              <div className="ag-ab-name">{ability.displayName}</div>
              <p><RichText text={ability.description} /></p>
            </div>
          )}
        </section>

        {/* ---- center: portrait ---- */}
        {agent.fullPortrait && (
          <img
            key={`p-${agent.uuid}`}
            className="ag-portrait"
            src={agent.fullPortraitV2 ?? agent.fullPortrait}
            alt={agent.displayName}
          />
        )}

        {/* ---- right: bio & role ---- */}
        <section className="ag-right" key={`r-${agent.uuid}`}>
          <div className="ag-card brackets">
            <div className="group-label">{t('agents.biography')}</div>
            <p>{agent.description}</p>
          </div>
          {agent.role && (
            <div className="ag-card brackets">
              <div className="group-label">{t('agents.role', { role: agent.role.displayName })}</div>
              <p>{agent.role.description}</p>
            </div>
          )}
          <button className="btn ghost sm" onClick={() => setDossier(true)}>{t('agents.fullDossier')}</button>
        </section>
      </div>

      {/* ---- bottom: role filter + grid + lock in ---- */}
      <section className="ag-select">
        <div className="ag-lock">
          <button
            className={`btn lock ${locked ? 'done' : ''}`}
            onClick={() => {
              setLocked(true);
              setDossier(true);
            }}
          >
            {locked ? (<><IconCheck /> {t('agents.locked')}</>) : t('agents.lock')}
          </button>
        </div>
        <div className="ag-select-row">
          <div className="ag-roles" {...tourAttr('role-filter')} role="radiogroup" aria-label={t('agents.filterByRole')}>
            <button className={`ag-role-btn ${role === 'all' ? 'on' : ''}`} onClick={() => setRole('all')} title={t('agents.allRoles')}>
              <span className="all">{t('common.all')}</span>
            </button>
            {roles.map((r) => (
              <button
                key={r.uuid}
                className={`ag-role-btn ${role === r.uuid ? 'on' : ''}`}
                onClick={() => setRole(role === r.uuid ? 'all' : r.uuid)}
                title={r.displayName}
                aria-label={r.displayName}
              >
                <img src={r.displayIcon} alt="" />
              </button>
            ))}
          </div>
          <div className="ag-grid" {...tourAttr('agent-grid')}>
            {visible.map((a) => (
              <button
                key={a.uuid}
                className={`ag-tile ${a.uuid === agent.uuid ? 'on' : ''}`}
                onClick={() => select(a)}
                title={`${a.displayName} · ${a.role?.displayName ?? ''}`}
                aria-label={a.displayName}
                aria-pressed={a.uuid === agent.uuid}
              >
                <img src={a.displayIcon} alt="" loading="lazy" />
                {a.role && <img className="ag-tile-role" src={a.role.displayIcon} alt="" />}
              </button>
            ))}
          </div>
          <div className="ag-roles-label label">
            {role === 'all' ? t('agents.count', { count: agents.length }) : `${visible.length} · ${roles.find((r) => r.uuid === role)?.displayName}`}
          </div>
        </div>
      </section>

      {dossier && <AgentDossier agent={agent} onClose={() => setDossier(false)} />}
    </main>
  );
}

function AgentDossier({ agent, onClose }: { agent: Agent; onClose: () => void }) {
  const { t } = useTranslation();
  const abilities = sortAbilities(agent.abilities);
  const g = agent.backgroundGradientColors ?? [];
  return (
    <Modal title={agent.displayName} eyebrow={agent.role?.displayName ?? t('agents.agent')} onClose={onClose} width={1080} className="dossier">
      <div className="dossier-layout" style={{ '--g1': hexa(g[0]), '--g3': hexa(g[2]) } as React.CSSProperties}>
        <div className="dossier-art">
          {agent.background && <img className="dossier-bg" src={agent.background} alt="" />}
          {agent.fullPortrait && <img className="dossier-portrait" src={agent.fullPortrait} alt="" />}
        </div>
        <div className="dossier-info">
          <div className="group-label">{t('agents.biography')}</div>
          <p className="dossier-bio">{agent.description}</p>
          {agent.role && (
            <div className="dossier-role">
              <img src={agent.role.displayIcon} alt="" />
              <div>
                <strong>{agent.role.displayName}</strong>
                <p>{agent.role.description}</p>
              </div>
            </div>
          )}
          <div className="group-label" style={{ marginTop: 18 }}>{t('agents.kit')}</div>
          <div className="dossier-abilities">
            {abilities.map((a) => (
              <div key={a.slot} className={`dossier-ab ${a.slot === 'Ultimate' ? 'ult' : ''}`}>
                <div className="dossier-ab-icon">
                  {a.displayIcon ? <img src={a.displayIcon} alt="" /> : <span className="ag-ab-p">P</span>}
                  <span className="dossier-ab-key">{abilityLabel(a)}</span>
                </div>
                <div>
                  <div className="label">{slotName(a.slot)}</div>
                  <strong>{a.displayName}</strong>
                  <p><RichText text={a.description} /></p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
