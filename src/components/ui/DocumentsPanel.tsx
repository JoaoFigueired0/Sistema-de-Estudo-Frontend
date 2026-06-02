import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../../lib/api';
import { DocumentUploadModal } from './DocumentUploadModal';
import { DocumentDetailModal } from './DocumentDetailModal';
import type { Document } from '../../lib/api';
import {
  loadEditorDocs, toggleDocInBoard,
  MODALITIES, MODALITY_COLORS,
  type SavedDoc, type Modality,
} from '../../lib/editorDocs';
import { useStore } from '../../lib/store';

// ── Helpers ────────────────────────────────────────────────────
function ModalityTag({ modality }: { modality: Modality }) {
  const c = MODALITY_COLORS[modality];
  return (
    <span style={{
      display: 'inline-block', padding: '2px 9px', borderRadius: 20,
      fontSize: 11, fontWeight: 600, letterSpacing: 0.2,
      background: c.bg, color: c.color, border: `1px solid ${c.border}`,
      whiteSpace: 'nowrap',
    }}>{modality}</span>
  );
}

function StatusBadge({ inBoard }: { inBoard: boolean }) {
  return inBoard ? (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#4ade80', fontWeight: 600 }}>
      <span style={{ fontSize: 14 }}>✓</span> No quadro
    </span>
  ) : (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>
      <span style={{ fontSize: 14, fontWeight: 700 }}>—</span> Fora do quadro
    </span>
  );
}

function ApiStatusBadge({ status }: { status: Document['status'] }) {
  const map = {
    done:       { bg: '#22c55e22', color: '#22c55e', label: 'Pronto' },
    processing: { bg: '#eab30822', color: '#eab308', label: 'Processando' },
    pending:    { bg: '#6b728022', color: '#6b7280', label: 'Pendente' },
    error:      { bg: '#ef444422', color: '#f87171', label: 'Erro' },
  };
  const s = map[status];
  return (
    <span style={{ display: 'inline-block', padding: '1px 7px', borderRadius: 3, background: s.bg, color: s.color, fontSize: 10, fontWeight: 700 }}>
      {s.label}
    </span>
  );
}

// ── Editor docs table ──────────────────────────────────────────
type StatusFilter = 'all' | 'in' | 'out';

function EditorDocsTable({ onClose }: { onClose: () => void }) {
  const { openDocInEditor } = useStore();
  const [docs, setDocs] = useState<SavedDoc[]>([]);
  const [modalityFilter, setModalityFilter] = useState<Modality | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const reload = () => setDocs(loadEditorDocs());

  useEffect(() => { reload() }, []);

  const filtered = docs.filter((d) => {
    if (modalityFilter !== 'all' && d.modality !== modalityFilter) return false;
    if (statusFilter === 'in'  && !d.inBoard) return false;
    if (statusFilter === 'out' && d.inBoard)  return false;
    return true;
  });

  const handleToggleBoard = (id: string) => { toggleDocInBoard(id); reload(); };

  const handleOpenInEditor = (doc: SavedDoc) => {
    openDocInEditor(doc);
    onClose();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      {/* Filters */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
        padding: '12px 20px', borderBottom: '1px solid var(--border)',
        background: 'var(--bg-surface)',
      }}>
        {/* Modality filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Modalidade:</span>
          {(['all', ...MODALITIES] as (Modality | 'all')[]).map((m) => (
            <button
              key={m}
              onClick={() => setModalityFilter(m)}
              style={{
                padding: '3px 10px', borderRadius: 20, fontSize: 11, cursor: 'pointer', transition: 'all 0.1s',
                border: modalityFilter === m
                  ? m === 'all' ? '1px solid var(--accent)' : `1px solid ${MODALITY_COLORS[m as Modality].border}`
                  : '1px solid var(--border)',
                background: modalityFilter === m
                  ? m === 'all' ? 'var(--accent-dim)' : MODALITY_COLORS[m as Modality].bg
                  : 'transparent',
                color: modalityFilter === m
                  ? m === 'all' ? 'var(--accent)' : MODALITY_COLORS[m as Modality].color
                  : 'var(--text-muted)',
                fontWeight: modalityFilter === m ? 600 : 400,
              }}
            >{m === 'all' ? 'Todas' : m}</button>
          ))}
        </div>

        <div style={{ width: 1, height: 20, background: 'var(--border)' }} />

        {/* Status filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Status:</span>
          {([
            { val: 'all', label: 'Todos' },
            { val: 'in',  label: '✓ No quadro' },
            { val: 'out', label: '— Fora do quadro' },
          ] as { val: StatusFilter; label: string }[]).map(({ val, label }) => (
            <button
              key={val}
              onClick={() => setStatusFilter(val)}
              style={{
                padding: '3px 10px', borderRadius: 20, fontSize: 11, cursor: 'pointer', transition: 'all 0.1s',
                border: statusFilter === val ? '1px solid var(--accent)' : '1px solid var(--border)',
                background: statusFilter === val ? 'var(--accent-dim)' : 'transparent',
                color: statusFilter === val ? 'var(--accent)' : 'var(--text-muted)',
                fontWeight: statusFilter === val ? 600 : 400,
              }}
            >{label}</button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {filtered.length === 0 ? (
          <div style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
            Nenhum documento encontrado.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', position: 'sticky', top: 0, background: 'var(--bg-surface)', zIndex: 1 }}>
                {['Título', 'Modalidade', 'Status', 'Criado em', 'Ações'].map((h) => (
                  <th key={h} style={{
                    padding: '10px 16px', textAlign: 'left',
                    fontSize: 11, fontWeight: 600, color: 'var(--text-muted)',
                    letterSpacing: 0.5, textTransform: 'uppercase',
                    whiteSpace: 'nowrap',
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((doc) => (
                <tr
                  key={doc.id}
                  style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.1s' }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLTableRowElement).style.background = 'var(--bg-elevated)' }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLTableRowElement).style.background = 'transparent' }}
                >
                  {/* Title */}
                  <td style={{ padding: '12px 16px', maxWidth: 220 }}>
                    <span style={{
                      fontSize: 13, fontWeight: 600, color: 'var(--text-primary)',
                      display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                      {doc.title || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Sem título</span>}
                    </span>
                  </td>

                  {/* Modality */}
                  <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                    {doc.modality
                      ? <ModalityTag modality={doc.modality} />
                      : <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>—</span>
                    }
                  </td>

                  {/* Status */}
                  <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                    <StatusBadge inBoard={doc.inBoard} />
                  </td>

                  {/* Date */}
                  <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {new Date(doc.savedAt).toLocaleDateString('pt-BR')}
                    </span>
                  </td>

                  {/* Actions */}
                  <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        onClick={() => handleOpenInEditor(doc)}
                        style={{
                          padding: '4px 10px', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer',
                          background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                          color: 'var(--text-secondary)', transition: 'all 0.1s',
                        }}
                        onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--accent)'; (e.currentTarget as HTMLButtonElement).style.color = 'var(--accent)' }}
                        onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)'; (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-secondary)' }}
                      >
                        Ver no editor
                      </button>
                      <button
                        onClick={() => handleToggleBoard(doc.id)}
                        style={{
                          padding: '4px 10px', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer', transition: 'all 0.1s',
                          background: doc.inBoard ? '#ef444418' : 'var(--accent-dim)',
                          border: doc.inBoard ? '1px solid #ef444444' : '1px solid var(--accent)',
                          color: doc.inBoard ? '#f87171' : 'var(--accent)',
                        }}
                      >
                        {doc.inBoard ? 'Remover do quadro' : 'Enviar ao quadro'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ── Uploaded API docs list (unchanged inner logic) ─────────────
function ApiDocsList({ contextId, onClose: _onClose }: { contextId: string; onClose: () => void }) {
  const [docs, setDocs]             = useState<Document[]>([]);
  const [loading, setLoading]       = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selected, setSelected]     = useState<Document | null>(null);

  const load = async () => {
    setLoading(true);
    try { setDocs(await api.documents.listByContext(contextId)); }
    catch { setDocs([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { load() }, [contextId]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end' }}>
        <button
          onClick={() => setUploadOpen(true)}
          style={{
            display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px',
            background: 'var(--accent)', border: 'none', borderRadius: 7,
            color: '#000', fontSize: 12, fontWeight: 700, cursor: 'pointer',
          }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14M5 12h14" strokeLinecap="round"/></svg>
          Enviar arquivo
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {loading ? (
          <div style={{ padding: '32px 16px', textAlign: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2.5" strokeLinecap="round" style={{ animation: 'spin 0.8s linear infinite' }}>
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
            </svg>
          </div>
        ) : docs.length === 0 ? (
          <p style={{ padding: '32px 16px', textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>Nenhum arquivo enviado</p>
        ) : (
          docs.map((doc) => (
            <button
              key={doc.id}
              onClick={() => setSelected(doc)}
              style={{ width: '100%', padding: '12px 16px', background: 'none', border: 'none', borderBottom: '1px solid var(--border)', cursor: 'pointer', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 6, transition: 'background 0.1s' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--bg-elevated)' }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'none' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ display: 'inline-block', padding: '1px 6px', borderRadius: 3, background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', flexShrink: 0 }}>
                  {doc.type}
                </span>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                  {doc.name}
                </span>
                <ApiStatusBadge status={doc.status} />
              </div>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {new Date(doc.uploadedAt).toLocaleDateString('pt-BR')}
              </span>
            </button>
          ))
        )}
      </div>

      <DocumentUploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} contextId={contextId} onUploaded={() => { load(); setUploadOpen(false) }} />
      <DocumentDetailModal document={selected} onClose={() => setSelected(null)} />
    </>
  );
}

// ── Panel ──────────────────────────────────────────────────────
interface Props {
  open: boolean;
  onClose: () => void;
  contextId: string;
}

type PanelTab = 'editor' | 'arquivos';

export function DocumentsPanel({ open, onClose, contextId }: Props) {
  const [activeTab, setActiveTab] = useState<PanelTab>('editor');

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ position: 'fixed', inset: 0, zIndex: 30 }}
            onClick={onClose}
          />

          <motion.aside
            initial={{ x: -740, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -740, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            style={{
              position: 'fixed', top: 0, left: 0, bottom: 0, width: 740,
              background: 'var(--bg-surface)', borderRight: '1px solid var(--border)',
              display: 'flex', flexDirection: 'column', zIndex: 40,
            }}
          >
            {/* Header */}
            <div style={{
              padding: '14px 20px', borderBottom: '1px solid var(--border)',
              display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0,
            }}>
              <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)', flex: 1 }}>
                Documentos
              </span>
              <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 20, lineHeight: 1, padding: '0 4px' }}>×</button>
            </div>

            {/* Tab switcher */}
            <div style={{
              display: 'flex', gap: 0, borderBottom: '1px solid var(--border)',
              flexShrink: 0, background: 'var(--bg-surface)',
            }}>
              {([
                { val: 'editor',   label: 'Do Editor' },
                { val: 'arquivos', label: 'Arquivos Enviados' },
              ] as { val: PanelTab; label: string }[]).map(({ val, label }) => (
                <button
                  key={val}
                  onClick={() => setActiveTab(val)}
                  style={{
                    padding: '10px 20px', fontSize: 12, fontWeight: activeTab === val ? 700 : 500,
                    background: 'transparent', border: 'none', cursor: 'pointer',
                    borderBottom: activeTab === val ? '2px solid var(--accent)' : '2px solid transparent',
                    color: activeTab === val ? 'var(--accent)' : 'var(--text-muted)',
                    transition: 'all 0.15s',
                  }}
                >{label}</button>
              ))}
            </div>

            {/* Content */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              {activeTab === 'editor'
                ? <EditorDocsTable onClose={onClose} />
                : <ApiDocsList contextId={contextId} onClose={onClose} />
              }
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
