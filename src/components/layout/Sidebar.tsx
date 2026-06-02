import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore, type AppTab } from '../../lib/store'

// ── Responsive hook ────────────────────────────────────────────
function useMobile() {
  const [mobile, setMobile] = useState(() => window.innerWidth < 768)
  useEffect(() => {
    const h = () => setMobile(window.innerWidth < 768)
    window.addEventListener('resize', h)
    return () => window.removeEventListener('resize', h)
  }, [])
  return mobile
}

// ── Icons ──────────────────────────────────────────────────────
function IconBoard() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3"  y="3"  width="7" height="7" rx="1.5"/>
      <rect x="14" y="3"  width="7" height="7" rx="1.5"/>
      <rect x="14" y="14" width="7" height="7" rx="1.5"/>
      <rect x="3"  y="14" width="7" height="7" rx="1.5"/>
    </svg>
  )
}
function IconDocs() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/>
      <line x1="16" y1="17" x2="8" y2="17"/>
      <line x1="10" y1="9"  x2="8" y2="9"/>
    </svg>
  )
}
function IconEditor() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
    </svg>
  )
}
function IconGraph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="5"  r="2"/>
      <circle cx="5"  cy="19" r="2"/>
      <circle cx="19" cy="19" r="2"/>
      <line x1="12" y1="7"  x2="5"  y2="17"/>
      <line x1="12" y1="7"  x2="19" y2="17"/>
      <line x1="7"  y1="19" x2="17" y2="19"/>
    </svg>
  )
}
function IconMemory() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="12" cy="5" rx="9" ry="3"/>
      <path d="M21 12c0 1.66-4.03 3-9 3S3 13.66 3 12"/>
      <path d="M3 5v14c0 1.66 4.03 3 9 3s9-1.34 9-3V5"/>
    </svg>
  )
}

// ── Nav config ─────────────────────────────────────────────────
const PRIMARY_NAV: { id: AppTab; label: string; icon: React.ReactNode }[] = [
  { id: 'graph',     label: 'Grafo',      icon: <IconGraph /> },
  { id: 'documents', label: 'Documentos', icon: <IconDocs /> },
  { id: 'editor',    label: 'Editor',     icon: <IconEditor /> },
  { id: 'board',     label: 'Quadro',     icon: <IconBoard /> },
  { id: 'memory',    label: 'Memória',    icon: <IconMemory /> },
]

// ── NavItem (desktop sidebar item) ────────────────────────────
function NavItem({
  item, active, onClick,
}: {
  item: { id: AppTab; label: string; icon: React.ReactNode }
  active: boolean
  onClick: () => void
}) {
  const [hover, setHover] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      title={item.label}
      style={{
        display: 'flex', alignItems: 'center', gap: 11,
        width: 'calc(100% - 8px)', padding: '10px 16px',
        marginLeft: 0, marginRight: 8,
        background: active ? 'rgba(0,229,255,0.13)' : hover ? 'rgba(255,255,255,0.04)' : 'transparent',
        border: 'none',
        boxShadow: active ? 'inset 2px 0 0 var(--accent)' : 'none',
        borderRadius: '0 8px 8px 0',
        color: active ? 'var(--accent)' : hover ? 'var(--text-primary)' : 'var(--text-secondary)',
        cursor: 'pointer',
        transition: 'all 0.15s ease',
        textAlign: 'left',
      }}
    >
      <span style={{
        flexShrink: 0,
        opacity: active ? 1 : hover ? 0.85 : 0.6,
        transition: 'opacity 0.15s ease',
      }}>
        {item.icon}
      </span>
      <span style={{
        fontSize: 13, fontWeight: active ? 700 : 500,
        letterSpacing: active ? -0.2 : -0.1,
        transition: 'font-weight 0.15s ease',
      }}>
        {item.label}
      </span>
    </button>
  )
}

// ── SidebarContent ─────────────────────────────────────────────
function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { activeTab, setActiveTab } = useStore()

  const go = (tab: AppTab) => {
    setActiveTab(tab)
    onNavigate?.()
  }

  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      height: '100%', overflow: 'hidden',
    }}>
      {/* Brand */}
      <div style={{
        padding: '20px 16px 16px',
        borderBottom: '1px solid var(--border)',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 9,
            background: 'linear-gradient(135deg, #00e5ff22, #00e5ff08)',
            border: '1px solid var(--accent)',
            boxShadow: '0 0 12px rgba(0,229,255,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}>
            <span style={{ fontWeight: 900, fontSize: 13, color: 'var(--accent)', letterSpacing: -0.5 }}>KG</span>
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.2, letterSpacing: -0.2 }}>
              Sistema de Estudo
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 1 }}>Knowledge Graph</div>
          </div>
        </div>
      </div>

      {/* Primary nav */}
      <nav style={{ flex: 1, padding: '12px 0 8px', overflowY: 'auto' }}>
        <div style={{
          padding: '2px 16px 8px',
          fontSize: 9, fontWeight: 700, letterSpacing: 1.2,
          color: 'var(--text-muted)', textTransform: 'uppercase',
        }}>
          Navegação
        </div>
        {PRIMARY_NAV.map((item) => (
          <NavItem key={item.id} item={item} active={activeTab === item.id} onClick={() => go(item.id)} />
        ))}
      </nav>

      {/* Footer */}
      <div style={{
        padding: '10px 16px',
        borderTop: '1px solid var(--border)',
        flexShrink: 0,
      }}>
        <div style={{ fontSize: 10, color: 'var(--text-muted)', textAlign: 'center' }}>
          Sistema de Estudo
        </div>
      </div>
    </div>
  )
}

const SIDEBAR_W = 220

// ── Public Sidebar (desktop) ───────────────────────────────────
export function Sidebar() {
  const { sidebarOpen, setSidebarOpen } = useStore()
  const mobile = useMobile()

  // On desktop: always visible. On mobile: use bottom nav instead.
  if (!mobile) {
    return (
      <aside style={{
        width: SIDEBAR_W, flexShrink: 0,
        background: 'var(--bg-surface)',
        borderRight: '1px solid var(--border)',
        height: '100vh',
        position: 'relative', zIndex: 10,
      }}>
        <SidebarContent />
      </aside>
    )
  }

  // Mobile: overlay drawer (kept for hamburger menu access)
  return (
    <AnimatePresence>
      {sidebarOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setSidebarOpen(false)}
            style={{
              position: 'fixed', inset: 0, zIndex: 40,
              background: 'rgba(0,0,0,0.7)',
              backdropFilter: 'blur(4px)',
            }}
          />
          {/* Drawer */}
          <motion.aside
            key="drawer"
            initial={{ x: -SIDEBAR_W }} animate={{ x: 0 }} exit={{ x: -SIDEBAR_W }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            style={{
              position: 'fixed', top: 0, left: 0, bottom: 0,
              width: SIDEBAR_W, zIndex: 50,
              background: 'var(--bg-surface)',
              borderRight: '1px solid var(--border)',
              boxShadow: '4px 0 32px rgba(0,0,0,0.6)',
            }}
          >
            {/* Close button */}
            <button
              onClick={() => setSidebarOpen(false)}
              style={{
                position: 'absolute', top: 14, right: 12,
                background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                borderRadius: 6, width: 30, height: 30,
                color: 'var(--text-muted)', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 18, zIndex: 1,
                transition: 'all 0.15s',
              }}
            >×</button>
            <SidebarContent onNavigate={() => setSidebarOpen(false)} />
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

// ── Mobile bottom navigation bar ──────────────────────────────
export function MobileBottomNav() {
  const { activeTab, setActiveTab } = useStore()
  const mobile = useMobile()
  if (!mobile) return null

  return (
    <nav className="mobile-bottom-nav">
      {PRIMARY_NAV.map(({ id, label, icon }) => {
        const active = activeTab === id
        return (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`mobile-bottom-nav-item${active ? ' active' : ''}`}
          >
            <span style={{
              opacity: active ? 1 : 0.55,
              transition: 'opacity 0.15s',
            }}>
              {icon}
            </span>
            <span style={{ fontSize: 10, fontWeight: active ? 700 : 400 }}>{label}</span>
          </button>
        )
      })}
    </nav>
  )
}

// ── Hamburger button (shown in top bar on mobile) ──────────────
export function HamburgerButton() {
  const { setSidebarOpen } = useStore()
  const mobile = useMobile()
  if (!mobile) return null

  return (
    <button
      onClick={() => setSidebarOpen(true)}
      style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', gap: 4,
        width: 38, height: 38, flexShrink: 0,
        background: 'var(--bg-elevated)', border: '1px solid var(--border)',
        borderRadius: 8, cursor: 'pointer', padding: '9px 8px',
        transition: 'all 0.15s',
      }}
    >
      <span style={{ width: 16, height: 1.5, background: 'var(--text-secondary)', borderRadius: 1, display: 'block' }}/>
      <span style={{ width: 11, height: 1.5, background: 'var(--text-secondary)', borderRadius: 1, display: 'block' }}/>
      <span style={{ width: 16, height: 1.5, background: 'var(--text-secondary)', borderRadius: 1, display: 'block' }}/>
    </button>
  )
}
