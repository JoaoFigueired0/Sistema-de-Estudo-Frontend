import { useState, useCallback } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { motion, AnimatePresence } from 'framer-motion';

import { GraphCanvas }        from './components/graph/GraphCanvas';
import { EntityPanel }        from './components/panels/EntityPanel';
import { EdgeInspector }      from './components/panels/EdgeInspector';
import { ContextSwitcher }    from './components/ui/ContextSwitcher';
import { ContextRulesPanel }  from './components/ui/ContextRulesPanel';
import { ContextNotesDrawer } from './components/ui/ContextNotesDrawer';
import { ExtractionModal }    from './components/ui/ExtractionModal';
import { RecalculateButton }  from './components/ui/RecalculateButton';
import { SearchModal }        from './components/ui/SearchModal';
import { EditorTab }          from './components/editor/EditorTab';
import { BoardCanvas }        from './components/board/BoardCanvas';
import { DocumentsPage }      from './components/documents/DocumentsPage';
import { MemoryTab }          from './components/memory/MemoryTab';
import { Sidebar, MobileBottomNav, HamburgerButton } from './components/layout/Sidebar';
import { useStore }           from './lib/store';

// ── Notification toast ─────────────────────────────────────────
function NotificationToast() {
  const { notification } = useStore();
  return (
    <AnimatePresence>
      {notification && (
        <motion.div
          initial={{ y: 40, opacity: 0, scale: 0.95 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 40, opacity: 0, scale: 0.95 }}
          transition={{ type: 'spring', damping: 24, stiffness: 280 }}
          style={{
            position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
            zIndex: 200, display: 'flex', alignItems: 'center', gap: 10,
            padding: '10px 18px',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--accent)',
            borderRadius: 10,
            fontSize: 13, color: 'var(--accent)', fontWeight: 600,
            boxShadow: '0 4px 32px rgba(0,229,255,0.2), 0 2px 8px rgba(0,0,0,0.4)',
            whiteSpace: 'nowrap',
            backdropFilter: 'blur(8px)',
          }}
        >
          <span style={{
            width: 20, height: 20, borderRadius: '50%',
            background: 'var(--accent-dim)', border: '1px solid var(--accent)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </span>
          {notification}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── Error toast ────────────────────────────────────────────────
function ErrorToast() {
  const { error, setError } = useStore();
  return (
    <AnimatePresence>
      {error && (
        <motion.div
          initial={{ y: -48, opacity: 0, scale: 0.95 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -48, opacity: 0, scale: 0.95 }}
          transition={{ type: 'spring', damping: 24, stiffness: 280 }}
          style={{
            position: 'fixed', top: 16, left: '50%', transform: 'translateX(-50%)',
            zIndex: 200, display: 'flex', alignItems: 'center', gap: 12,
            padding: '11px 16px',
            background: '#120808',
            border: '1px solid #ef444450',
            borderRadius: 10,
            fontSize: 13, color: '#fca5a5',
            boxShadow: '0 4px 32px rgba(239,68,68,0.15), 0 2px 8px rgba(0,0,0,0.5)',
            maxWidth: 'calc(100vw - 32px)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <span style={{
            width: 20, height: 20, borderRadius: '50%',
            background: '#ef444420', border: '1px solid #ef444450',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#f87171" strokeWidth="3" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </span>
          <span style={{ flex: 1, lineHeight: 1.4 }}>{error}</span>
          <button
            onClick={() => setError(null)}
            style={{
              background: 'rgba(239,68,68,0.1)', border: '1px solid #ef444430',
              borderRadius: 6, color: '#fca5a5', cursor: 'pointer',
              fontSize: 12, padding: '3px 9px', flexShrink: 0,
              transition: 'all 0.15s',
            }}
          >
            Fechar
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── Graph sub-header ───────────────────────────────────────────
function GraphSubHeader({
  onExtract, onNotes, onSearch, onDocs,
  notesOpen, docsOpen,
}: {
  onExtract: () => void
  onNotes:   () => void
  onSearch:  () => void
  onDocs:    () => void
  notesOpen: boolean
  docsOpen:  boolean
}) {
  const { activeContextId } = useStore();
  return (
    <div style={{
      display: 'flex', alignItems: 'center', position: 'relative',
      padding: '8px 12px',
      background: 'var(--bg-surface)',
      borderBottom: '1px solid var(--border)',
      flexShrink: 0, zIndex: 10,
    }}>
      {/* Zona esquerda */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
        <ContextSwitcher />
      </div>

      {/* Zona central — botões Buscar + Extrair */}
      <div style={{
        position: 'absolute', left: '50%', transform: 'translateX(-50%)',
        display: 'flex', alignItems: 'center', gap: 6,
      }}>
        <button
          onClick={onSearch}
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
            padding: '6px 11px',
            background: 'transparent',
            border: '1px solid var(--border)',
            borderRadius: 7,
            color: 'var(--text-secondary)',
            fontSize: 12, fontWeight: 500, cursor: 'pointer',
            flexShrink: 0, transition: 'all 0.15s',
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border-hover)';
            (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-primary)';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)';
            (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-secondary)';
          }}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <span className="desktop-only" style={{ display: 'inline' }}>Buscar</span>
        </button>

        <button
          onClick={onExtract}
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            padding: '7px 14px', background: 'var(--accent)',
            border: 'none', borderRadius: 7, color: '#000',
            fontSize: 12, fontWeight: 700, cursor: 'pointer', flexShrink: 0,
            boxShadow: '0 2px 12px rgba(0,229,255,0.25)',
            transition: 'all 0.15s',
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.filter = 'brightness(1.1)' }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.filter = '' }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 5v14M5 12h14" strokeLinecap="round"/>
          </svg>
          Extrair
        </button>
      </div>

      {/* Zona direita — botões Notas + Docs */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
        {activeContextId && (
          <>
            {[
              {
                label: 'Notas', active: notesOpen, onClick: onNotes,
                icon: (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                    <line x1="16" y1="13" x2="8" y2="13"/>
                    <line x1="16" y1="17" x2="8" y2="17"/>
                  </svg>
                ),
              },
              {
                label: 'Docs', active: docsOpen, onClick: onDocs,
                icon: (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                  </svg>
                ),
              },
            ].map(({ label, active, onClick, icon }) => (
              <button
                key={label}
                onClick={onClick}
                style={{
                  display: 'flex', alignItems: 'center', gap: 5,
                  padding: '6px 11px',
                  background: active ? 'var(--accent-dim)' : 'transparent',
                  border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                  borderRadius: 7,
                  color: active ? 'var(--accent)' : 'var(--text-secondary)',
                  fontSize: 12, fontWeight: active ? 700 : 500, cursor: 'pointer',
                  flexShrink: 0, transition: 'all 0.15s',
                }}
                onMouseEnter={(e) => {
                  if (!active) {
                    (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border-hover)';
                    (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-primary)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!active) {
                    (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)';
                    (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-secondary)';
                  }
                }}
              >
                {icon}
                <span className="desktop-only" style={{ display: 'inline' }}>{label}</span>
              </button>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

// ── Mobile top bar ─────────────────────────────────────────────
function MobileTopBar() {
  const { activeTab } = useStore();
  const LABELS: Record<string, string> = {
    board: 'Quadro', documents: 'Documentos', editor: 'Editor', graph: 'Grafo',
  };
  return (
    <div
      className="mobile-topbar"
      style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '0 14px',
        background: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border)',
        flexShrink: 0,
      }}
    >
      <HamburgerButton />
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
        <div style={{
          width: 24, height: 24, borderRadius: 6,
          background: 'var(--accent-dim)', border: '1px solid var(--accent)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <span style={{ fontWeight: 900, fontSize: 10, color: 'var(--accent)' }}>KG</span>
        </div>
        <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>
          {LABELS[activeTab] ?? 'KG'}
        </span>
      </div>
    </div>
  );
}

// ── Main App ───────────────────────────────────────────────────
export default function App() {
  const [extractionOpen, setExtractionOpen] = useState(false);
  const [rulesOpen,  setRulesOpen]  = useState(false);
  const [notesOpen,  setNotesOpen]  = useState(false);
  const [docsOpen,   setDocsOpen]   = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const openExtraction  = useCallback(() => setExtractionOpen(true), []);
  const closeExtraction = useCallback(() => setExtractionOpen(false), []);

  const { activeContextId, activeTab } = useStore();

  return (
    <ReactFlowProvider>
      <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', position: 'relative' }}>

        {/* ── Left sidebar (desktop only) */}
        <div className="desktop-only" style={{ flexShrink: 0 }}>
          <Sidebar />
        </div>

        {/* ── Mobile drawer overlay */}
        <div className="mobile-only">
          <Sidebar />
        </div>

        {/* ── Right: header + content ───────────────────── */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>

          {/* Mobile top bar */}
          <div className="mobile-only">
            <MobileTopBar />
          </div>

          {/* Graph sub-header (only when Graph tab is active) */}
          {activeTab === 'graph' && (
            <GraphSubHeader
              onExtract={openExtraction}
              onNotes={() => setNotesOpen((v) => !v)}
              onSearch={() => setSearchOpen(true)}
              onDocs={() => setDocsOpen((v) => !v)}
              notesOpen={notesOpen}
              docsOpen={docsOpen}
            />
          )}

          {/* ── Main content ──────────────────────────────── */}
          <div style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>
            {activeTab === 'graph' ? (
              <>
                <div style={{ flex: 1, position: 'relative' }}>
                  <GraphCanvas />
                  <EdgeInspector />
                  <RecalculateButton />
                </div>
                <EntityPanel />
              </>
            ) : activeTab === 'board' ? (
              <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
                <BoardCanvas />
              </div>
            ) : activeTab === 'documents' ? (
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <DocumentsPage />
              </div>
            ) : activeTab === 'memory' ? (
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <MemoryTab />
              </div>
            ) : (
              <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
                <EditorTab />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Mobile bottom navigation ──────────────────────── */}
      <MobileBottomNav />

      {/* ── Modals ────────────────────────────────────────── */}
      <ExtractionModal open={extractionOpen} onClose={closeExtraction} />
      <ContextRulesPanel open={rulesOpen} onClose={() => setRulesOpen(false)} />
      {activeContextId && (
        <ContextNotesDrawer open={notesOpen} onClose={() => setNotesOpen(false)} contextId={activeContextId} />
      )}
      {activeContextId && (
        <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} contextId={activeContextId} />
      )}
      <NotificationToast />
      <ErrorToast />
    </ReactFlowProvider>
  );
}
