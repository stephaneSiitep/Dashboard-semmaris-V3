import React from 'react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000'
const authHeader = () => ({ 'Authorization': `Bearer ${localStorage.getItem('token') || ''}` })

const SITES_CONFIG = [
  {
    id: 'pca1',
    label: 'PCA Site 1',
    type: 'PCA',
    description: "Plan de Continuité d'Activité — Site principal",
    color: '#2563eb',
    bgColor: '#eff6ff',
    borderColor: '#bfdbfe',
    tag: 'PCA1',
  },
  {
    id: 'pca2',
    label: 'PCA Site 2',
    type: 'PCA',
    description: "Plan de Continuité d'Activité — Site secondaire",
    color: '#7c3aed',
    bgColor: '#f5f3ff',
    borderColor: '#ddd6fe',
    tag: 'PCA2',
  },
  {
    id: 'pra',
    label: 'PRA',
    type: 'PRA',
    description: "Plan de Reprise d'Activité — Site de secours",
    color: '#d97706',
    bgColor: '#fffbeb',
    borderColor: '#fde68a',
    tag: 'PRA',
  },
]

// Libellés lisibles par type d'équipement
const TYPE_LABELS = {
  Hyperviseur: 'ESXi',
  Server: 'Serveur',
  Camera: 'Caméra',
  Switch: 'Switch',
  PC: 'PC',
  Stockage: 'Stockage',
}

const IconSite = ({ size = 24, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
)

const IconVM = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="3" width="20" height="14" rx="2" />
    <path d="M8 21h8M12 17v4" />
  </svg>
)

const IconWarning = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
)

function StatusDot({ status }) {
  const isUp = (status || '').toUpperCase() === 'UP'
  const isUnknown = !status || status.toUpperCase() === 'UNKNOWN'
  const bg = isUnknown ? '#9ca3af' : isUp ? '#16a34a' : '#dc2626'
  return (
    <span style={{
      display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%',
      backgroundColor: bg,
      boxShadow: `0 0 0 3px ${bg}33`
    }} />
  )
}

// Indicateur de fraîcheur des données
function StaleDataBanner({ lastAt, thresholdMinutes = 30 }) {
  if (!lastAt) return null
  const age = (Date.now() - new Date(lastAt).getTime()) / 60000
  if (age <= thresholdMinutes) return null
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '8px',
      padding: '8px 12px', background: '#fef3c7', borderRadius: '6px',
      border: '1px solid #fde68a', fontSize: '12px', color: '#92400e', marginBottom: '12px'
    }}>
      <IconWarning size={14} />
      Données potentiellement périmées — dernière collecte il y a {Math.round(age)} min
    </div>
  )
}

function SiteCard({ site, allEquipment }) {
  const siteEquip = allEquipment.filter(e => {
    const loc = (e.location || '').toUpperCase()
    const name = (e.name || '').toUpperCase()
    return loc.includes(site.tag) || name.includes(site.tag)
  })

  const upCount = siteEquip.filter(e => e.ping_status === 'UP').length
  const totalCount = siteEquip.length

  const hyperviseurs = siteEquip.filter(e => e.type === 'Hyperviseur')
  const vmRunning = hyperviseurs.reduce((a, h) => a + (h.info_json?.vm_running || 0), 0)
  const vmTotal = hyperviseurs.reduce((a, h) => a + (h.info_json?.vm_total || 0), 0)

  // Regrouper par type pour l'affichage
  const byType = {}
  siteEquip.forEach(e => {
    if (!byType[e.type]) byType[e.type] = []
    byType[e.type].push(e)
  })

  const siteStatus = totalCount === 0
    ? 'unknown'
    : upCount === totalCount
      ? 'ok'
      : upCount === 0
        ? 'critical'
        : 'degraded'

  const statusLabel = { ok: '✓ Opérationnel', critical: '✕ Hors ligne', degraded: '⚠ Dégradé', unknown: '? Non configuré' }
  const statusColor = { ok: '#16a34a', critical: '#dc2626', degraded: '#d97706', unknown: '#6b7280' }
  const statusBg = { ok: '#f0fdf4', critical: '#fff1f2', degraded: '#fffbeb', unknown: '#f9fafb' }

  // Dernière collecte du site (la plus récente parmi tous les équipements)
  const lastCollects = siteEquip.map(e => e.last_info_at || e.last_ping_at).filter(Boolean)
  const lastAt = lastCollects.length > 0
    ? lastCollects.sort().reverse()[0]
    : null

  return (
    <div style={{
      background: site.bgColor, borderRadius: '16px', padding: '24px',
      border: `2px solid ${site.borderColor}`, position: 'relative', overflow: 'hidden'
    }}>
      {/* Badge type */}
      <div style={{
        position: 'absolute', top: '16px', right: '16px',
        padding: '3px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: '700',
        backgroundColor: site.color, color: 'white', letterSpacing: '0.5px'
      }}>
        {site.type}
      </div>

      {/* En-tête */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
        <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: site.color, color: 'white' }}>
          <IconSite size={24} color="white" />
        </div>
        <div>
          <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '700', color: '#1f2937' }}>{site.label}</h3>
          <p style={{ margin: 0, fontSize: '12px', color: '#6b7280', marginTop: '2px' }}>{site.description}</p>
        </div>
      </div>

      <StaleDataBanner lastAt={lastAt} thresholdMinutes={30} />

      {/* Statut global */}
      <div style={{
        padding: '10px 14px', borderRadius: '8px', marginBottom: '12px',
        backgroundColor: statusBg[siteStatus], border: '1px solid rgba(0,0,0,0.08)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between'
      }}>
        <span style={{ fontSize: '14px', fontWeight: '600', color: statusColor[siteStatus] }}>
          {statusLabel[siteStatus]}
        </span>
        {totalCount > 0 && (
          <span style={{ fontSize: '13px', color: '#6b7280' }}>
            {upCount} / {totalCount} équipements opérationnels
          </span>
        )}
      </div>

      {/* VMs actives */}
      {vmTotal > 0 && (
        <div style={{
          padding: '8px 12px', borderRadius: '8px', marginBottom: '12px',
          backgroundColor: 'white', border: '1px solid rgba(0,0,0,0.06)',
          display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#374151'
        }}>
          <IconVM size={15} />
          <b style={{ color: '#16a34a' }}>{vmRunning}</b>&nbsp;VMs actives /&nbsp;<b>{vmTotal}</b>&nbsp;total
        </div>
      )}

      {/* Équipements par type */}
      {totalCount === 0 ? (
        <div style={{ textAlign: 'center', padding: '20px', color: '#9ca3af', fontSize: '13px' }}>
          <p style={{ margin: 0 }}>Aucun équipement associé à ce site.</p>
          <p style={{ fontSize: '12px', marginTop: '6px' }}>
            Renseignez <b>{site.tag}</b> dans le champ <b>Localisation</b><br />
            de vos équipements (via Panel Admin).
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {Object.entries(byType).map(([type, equips]) => (
            <div key={type}>
              <div style={{ fontSize: '10px', fontWeight: '700', color: site.color, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '4px' }}>
                {TYPE_LABELS[type] || type} ({equips.length})
              </div>
              {equips.slice(0, 6).map(eq => (
                <div key={eq.id} style={{
                  display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 10px',
                  backgroundColor: 'white', borderRadius: '6px', border: '1px solid rgba(0,0,0,0.05)',
                  marginBottom: '3px'
                }}>
                  <StatusDot status={eq.ping_status} />
                  <span style={{ flex: 1, fontSize: '13px', fontWeight: '500', color: '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {eq.name}
                  </span>
                  <span style={{ fontSize: '11px', color: '#9ca3af', fontFamily: 'monospace', flexShrink: 0 }}>{eq.ip}</span>
                </div>
              ))}
              {equips.length > 6 && (
                <div style={{ textAlign: 'center', fontSize: '11px', color: '#9ca3af', marginTop: '2px' }}>
                  +{equips.length - 6} autres
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ArchitectureSchema() {
  return (
    <div style={{
      background: 'white', borderRadius: '12px', padding: '20px',
      border: '1px solid #e5e7eb', marginBottom: '24px'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '700', color: '#1f2937' }}>
          Architecture PCA / PRA — Vue théorique
        </h3>
        <span style={{
          padding: '3px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: '600',
          backgroundColor: '#fef3c7', color: '#92400e', border: '1px solid #fde68a'
        }}>
          Non monitoré en temps réel
        </span>
      </div>

      {/* Avertissement explicite */}
      <div style={{
        display: 'flex', alignItems: 'flex-start', gap: '10px',
        padding: '10px 14px', background: '#fff7ed', borderRadius: '8px',
        border: '1px solid #fed7aa', marginBottom: '16px', fontSize: '13px', color: '#9a3412'
      }}>
        <IconWarning size={16} />
        <span>
          Ce schéma représente l'architecture <b>cible théorique</b>. L'état réel de la réplication
          (SafeKit, vSphere Replication, ou autre) n'est <b>pas monitoré</b> par le dashboard.
          Pour superviser la réplication, un script de collecte dédié est nécessaire.
        </span>
      </div>

      {/* Schéma visuel */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0', flexWrap: 'wrap', padding: '10px 0' }}>
        {SITES_CONFIG.map((site, i) => (
          <React.Fragment key={site.id}>
            <div style={{ textAlign: 'center' }}>
              <div style={{
                width: '90px', height: '90px', borderRadius: '12px',
                backgroundColor: site.bgColor, border: `2px solid ${site.color}`,
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px'
              }}>
                <IconSite size={28} color={site.color} />
                <span style={{ fontSize: '10px', fontWeight: '700', color: site.color }}>{site.type}</span>
              </div>
              <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '6px', maxWidth: '90px' }}>{site.label}</div>
            </div>
            {i < SITES_CONFIG.length - 1 && (
              <div style={{ display: 'flex', alignItems: 'center', padding: '0 8px' }}>
                <div style={{ height: '2px', width: '50px', backgroundColor: '#d1d5db', position: 'relative' }}>
                  <div style={{
                    position: 'absolute', top: '-9px', left: '50%', transform: 'translateX(-50%)',
                    fontSize: '9px', color: '#9ca3af', whiteSpace: 'nowrap', backgroundColor: 'white', padding: '0 4px'
                  }}>
                    {i === 0 ? 'Active-Active' : 'Async'}
                  </div>
                </div>
                <span style={{ fontSize: '16px', color: '#d1d5db' }}>→</span>
              </div>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  )
}

export default function PcaPra() {
  const [allEquipment, setAllEquipment] = React.useState([])
  const [loading, setLoading] = React.useState(true)
  const [lastRefresh, setLastRefresh] = React.useState(null)
  const [error, setError] = React.useState(null)

  const fetchData = React.useCallback(async () => {
    try {
      setError(null)
      // Récupérer TOUS les types d'équipements
      const types = ['Server', 'Hyperviseur', 'Camera', 'Switch', 'PC', 'Stockage']
      const responses = await Promise.all(
        types.map(t => fetch(`${API}/equipment?type=${t}`, { headers: authHeader() }))
      )

      if (responses[0].status === 401) { window.location.assign('/login'); return }

      const datasets = await Promise.all(
        responses.map(r => r.ok ? r.json() : [])
      )

      const combined = datasets.flat().filter(Array.isArray(datasets[0]) ? Boolean : e => e?.id)
      setAllEquipment(combined)
      setLastRefresh(new Date())
    } catch (e) {
      console.error('Erreur chargement PCA/PRA:', e)
      setError('Impossible de charger les données. Vérifiez que l\'API est accessible.')
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    fetchData()
    const id = setInterval(fetchData, 30000)
    return () => clearInterval(id)
  }, [fetchData])

  const upTotal = allEquipment.filter(e => e.ping_status === 'UP').length
  const hyperviseurs = allEquipment.filter(e => e.type === 'Hyperviseur')

  // Équipements associés à au moins un site
  const assignedCount = allEquipment.filter(e =>
    SITES_CONFIG.some(site =>
      (e.location || '').toUpperCase().includes(site.tag) ||
      (e.name || '').toUpperCase().includes(site.tag)
    )
  ).length

  if (loading) {
    return (
      <div className="home-wrap">
        <h1 className="page-title">PCA / PRA — Continuité et Reprise d'Activité</h1>
        <div className="loading-message"><p>Chargement...</p></div>
      </div>
    )
  }

  return (
    <div className="home-wrap">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
        <h1 className="page-title" style={{ margin: 0 }}>PCA / PRA — Continuité et Reprise d'Activité</h1>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {lastRefresh && (
            <span style={{ fontSize: '12px', color: '#9ca3af' }}>
              Actualisé à {lastRefresh.toLocaleTimeString('fr-FR')}
            </span>
          )}
          <button onClick={fetchData} style={{
            padding: '6px 14px', borderRadius: '6px', border: '1px solid #e5e7eb',
            background: 'white', fontSize: '13px', cursor: 'pointer', color: '#374151'
          }}>
            Actualiser
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', background: '#fef2f2', borderRadius: '8px', border: '1px solid #fecaca', color: '#dc2626', marginBottom: '16px', fontSize: '13px' }}>
          {error}
        </div>
      )}

      {/* KPIs globaux */}
      <div style={{ display: 'flex', gap: '14px', marginBottom: '24px', flexWrap: 'wrap' }}>
        {[
          { label: 'Équipements en ligne', value: `${upTotal} / ${allEquipment.length}`, color: upTotal < allEquipment.length ? '#dc2626' : '#16a34a' },
          { label: 'Équipements associés à un site', value: `${assignedCount} / ${allEquipment.length}`, sub: 'avec tag PCA1/PCA2/PRA', color: '#374151' },
          { label: 'Sites PCA', value: 2, sub: 'Active-Active (théorique)', color: '#2563eb' },
          { label: 'Hyperviseurs ESXi', value: hyperviseurs.length, sub: `${hyperviseurs.filter(h => h.ping_status === 'UP').length} en ligne`, color: '#374151' },
        ].map(k => (
          <div key={k.label} style={{
            flex: 1, minWidth: '140px', background: 'white', borderRadius: '10px',
            padding: '14px 18px', boxShadow: '0 1px 3px rgba(0,0,0,0.08)', border: '1px solid #e5e7eb'
          }}>
            <div style={{ fontSize: '11px', color: '#9ca3af', marginBottom: '3px' }}>{k.label}</div>
            <div style={{ fontSize: '26px', fontWeight: '700', color: k.color }}>{k.value}</div>
            {k.sub && <div style={{ fontSize: '11px', color: '#6b7280' }}>{k.sub}</div>}
          </div>
        ))}
      </div>

      {/* Schéma d'architecture (clairement marqué comme théorique) */}
      <ArchitectureSchema />

      {/* Astuce si des équipements ne sont pas tagués */}
      {allEquipment.length > 0 && assignedCount < allEquipment.length && (
        <div style={{
          padding: '12px 16px', background: '#fffbeb', borderRadius: '8px',
          border: '1px solid #fde68a', marginBottom: '20px', fontSize: '13px', color: '#92400e'
        }}>
          💡 <b>{allEquipment.length - assignedCount} équipement(s)</b> ne sont associés à aucun site.
          Renseignez <b>PCA1</b>, <b>PCA2</b> ou <b>PRA</b> dans le champ <b>Localisation</b>
          de chaque équipement (Panel Admin → fiche équipement).
        </div>
      )}

      {/* Cartes par site */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
        {SITES_CONFIG.map(site => (
          <SiteCard key={site.id} site={site} allEquipment={allEquipment} />
        ))}
      </div>
    </div>
  )
}
