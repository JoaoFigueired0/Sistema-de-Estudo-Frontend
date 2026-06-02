import { useCallback, useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { DocumentUploadModal } from '../ui/DocumentUploadModal';
import { DocumentDetailModal } from '../ui/DocumentDetailModal';
import { ContextSwitcher } from '../ui/ContextSwitcher';
import type { Document } from '../../lib/api';
import {
  loadEditorDocs,
  MODALITIES, MODALITY_COLORS,
  type SavedDoc, type Modality,
} from '../../lib/editorDocs';
import { useStore } from '../../lib/store';

function useMobile() {
  const [mobile, setMobile] = useState(() => window.innerWidth < 768)
  useEffect(() => {
    const h = () => setMobile(window.innerWidth < 768)
    window.addEventListener('resize', h)
    return () => window.removeEventListener('resize', h)
  }, [])
  return mobile
}

// ── Shared badge components ────────────────────────────────────
function ModalityTag({ modality }: { modality: Modality }) {
  const c = MODALITY_COLORS[modality];
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '2px 9px', borderRadius: 20,
      fontSize: 11, fontWeight: 600, letterSpacing: 0.2,
      background: c.bg, color: c.color, border: `1px solid ${c.border}`,
      whiteSpace: 'nowrap',
    }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: c.color, flexShrink: 0 }} />
      {modality}
    </span>
  );
}

function ApiStatusBadge({ status }: { status: Document['status'] }) {
  const map = {
    done:       { bg: '#22c55e18', color: '#22c55e', border: '#22c55e40', label: 'Pronto' },
    processing: { bg: '#eab30818', color: '#eab308', border: '#eab30840', label: 'Processando' },
    pending:    { bg: '#6b728018', color: '#6b7280', border: '#6b728040', label: 'Pendente' },
    error:      { bg: '#ef444418', color: '#f87171', border: '#ef444440', label: 'Erro' },
  };
  const s = map[status];
  return (
    <span style={{
      display: 'inline-block', padding: '2px 8px', borderRadius: 4,
      background: s.bg, color: s.color, border: `1px solid ${s.border}`,
      fontSize: 10, fontWeight: 700,
    }}>
      {s.label}
    </span>
  );
}

// ── html → plain text helper ───────────────────────────────────
function htmlToText(html: string): string {
  const div = document.createElement('div');
  div.innerHTML = html;
  return (div.innerText || div.textContent || '').trim();
}

// ── Filter chip button ─────────────────────────────────────────
function FilterChip({
  label, active, onClick, color,
}: {
  label: string; active: boolean; onClick: () => void;
  color?: { bg: string; color: string; border: string };
}) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '4px 12px', borderRadius: 20, fontSize: 11, cursor: 'pointer',
        transition: 'all 0.12s', whiteSpace: 'nowrap', flexShrink: 0,
        fontWeight: active ? 700 : 400,
        border: active ? (color ? `1px solid ${color.border}` : '1px solid var(--accent)') : '1px solid var(--border)',
        background: active ? (color ? color.bg : 'var(--accent-dim)') : 'transparent',
        color: active ? (color ? color.color : 'var(--accent)') : 'var(--text-muted)',
      }}
    >
      {label}
    </button>
  );
}

// ── Editor docs section ────────────────────────────────────────
type StatusFilter = 'all' | 'in' | 'out';

function EditorDocsTab() {
  const { openDocInEditor, activeContextId, graphData, setGraphData } = useStore();
  const [docs, setDocs]               = useState<SavedDoc[]>([]);
  const [modalityFilter, setMFilter]  = useState<Modality | 'all'>('all');
  const [statusFilter,   setSFilter]  = useState<StatusFilter>('all');
  const [extracting,  setExtracting]  = useState<string | null>(null);
  const [extracted,   setExtracted]   = useState<Record<string, string>>({});
  const mobile = useMobile();

  const reload = () => setDocs(loadEditorDocs());
  useEffect(() => { reload() }, []);

  const handleExtract = useCallback(async (doc: SavedDoc) => {
    if (!activeContextId) return;
    const text = htmlToText(doc.content);
    if (text.length < 30) {
      setExtracted((p) => ({ ...p, [doc.id]: 'Texto muito curto' }));
      return;
    }
    setExtracting(doc.id);
    try {
      const result = await api.extract.run(text, activeContextId);
      if (graphData) {
        const existingIds  = new Set(graphData.entities.map((e) => e.id));
        const existingEdge = new Set(graphData.edges.map((e) => e.id));
        setGraphData({
          entities: [...graphData.entities, ...result.entities.filter((e) => !existingIds.has(e.id))],
          edges:    [...graphData.edges,    ...result.edges.filter((e) => !existingEdge.has(e.id))],
        });
      }
      const n = result.entities.length;
      setExtracted((p) => ({ ...p, [doc.id]: `✓ ${n} entidade${n !== 1 ? 's' : ''}` }));
    } catch {
      setExtracted((p) => ({ ...p, [doc.id]: 'Erro' }));
    } finally {
      setExtracting(null);
    }
  }, [activeContextId, graphData, setGraphData]);

  const filtered = docs.filter((d) => {
    if (modalityFilter !== 'all' && d.modality !== modalityFilter) return false;
    if (statusFilter === 'in'  && !d.inBoard) return false;
    if (statusFilter === 'out' &&  d.inBoard) return false;
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Filter bar */}
      <div
        className={mobile ? 'filter-bar-mobile' : undefined}
        style={{
          display: 'flex', alignItems: 'center', gap: 8,
          flexWrap: mobile ? undefined : 'wrap',
          padding: '10px 16px', borderBottom: '1px solid var(--border)',
          background: 'var(--bg-surface)', flexShrink: 0,
          overflowX: mobile ? 'auto' : undefined,
        }}
      >
        <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700, letterSpacing: 0.5, textTransform: 'uppercase', flexShrink: 0 }}>
          Modalidade:
        </span>
        {(['all', ...MODALITIES] as (Modality | 'all')[]).map((m) => {
          const c = m !== 'all' ? MODALITY_COLORS[m as Modality] : undefined;
          return (
            <FilterChip
              key={m}
              label={m === 'all' ? 'Todas' : m}
              active={modalityFilter === m}
              onClick={() => setMFilter(m)}
              color={c}
            />
          );
        })}

        <div style={{ width: 1, height: 16, background: 'var(--border)', flexShrink: 0, display: mobile ? 'none' : 'block' }} />

        <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700, letterSpacing: 0.5, textTransform: 'uppercase', flexShrink: 0 }}>
          Status:
        </span>
        {([
          { val: 'all', label: 'Todos' },
          { val: 'in',  label: 'No quadro' },
          { val: 'out', label: 'Fora' },
        ] as { val: StatusFilter; label: string }[]).map(({ val, label }) => (
          <FilterChip
            key={val}
            label={label}
            active={statusFilter === val}
            onClick={() => setSFilter(val)}
          />
        ))}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {filtered.length === 0 ? (
          <div style={{
            padding: '60px 24px', textAlign: 'center',
            color: 'var(--text-muted)', fontSize: 14,
          }}>
            Nenhum documento encontrado.
          </div>
        ) : mobile ? (
          /* Mobile: card list */
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '12px' }}>
            {filtered.map((doc) => (
              <div key={doc.id} style={{
                background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                borderRadius: 10, padding: '12px 14px',
                display: 'flex', flexDirection: 'column', gap: 10,
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontSize: 13, fontWeight: 700, color: 'var(--text-primary)',
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                      marginBottom: 4,
                    }}>
                      {doc.title || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontWeight: 400 }}>Sem título</span>}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      {doc.modality && <ModalityTag modality={doc.modality} />}
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {new Date(doc.savedAt).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    onClick={() => openDocInEditor(doc)}
                    style={{
                      flex: 1, padding: '8px 0', borderRadius: 8, fontSize: 12, fontWeight: 600,
                      cursor: 'pointer', background: 'var(--bg-surface)',
                      border: '1px solid var(--border)', color: 'var(--text-secondary)',
                      minHeight: 44, transition: 'all 0.12s',
                    }}
                  >
                    Abrir editor
                  </button>
                  {extracted[doc.id] ? (
                    <div style={{
                      flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 11, fontWeight: 700,
                      color: extracted[doc.id].startsWith('✓') ? '#4ade80' : '#f87171',
                    }}>
                      {extracted[doc.id]}
                    </div>
                  ) : (
                    <button
                      onClick={() => handleExtract(doc)}
                      disabled={extracting === doc.id || !activeContextId}
                      style={{
                        flex: 1, padding: '8px 0', borderRadius: 8, fontSize: 12, fontWeight: 600,
                        cursor: !activeContextId ? 'not-allowed' : extracting === doc.id ? 'default' : 'pointer',
                        opacity: !activeContextId ? 0.4 : 1,
                        background: extracting === doc.id ? 'var(--bg-elevated)' : 'var(--accent-dim)',
                        border: `1px solid ${extracting === doc.id ? 'var(--border)' : 'var(--accent)'}`,
                        color: extracting === doc.id ? 'var(--text-muted)' : 'var(--accent)',
                        minHeight: 44, transition: 'all 0.12s',
                      }}
                    >
                      {extracting === doc.id ? 'Extraindo...' : 'Extrair'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Desktop: table */
          <table className="data-table">
            <thead>
              <tr>
                {['Título', 'Modalidade', 'Criado em', 'Ações', 'Grafo'].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((doc) => (
                <tr key={doc.id}>
                  <td style={{ maxWidth: 280 }}>
                    <span style={{
                      fontSize: 13, fontWeight: 600, color: 'var(--text-primary)',
                      display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                      {doc.title || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontWeight: 400 }}>Sem título</span>}
                    </span>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {doc.modality
                      ? <ModalityTag modality={doc.modality} />
                      : <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>—</span>}
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {new Date(doc.savedAt).toLocaleDateString('pt-BR')}
                    </span>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button
                      onClick={() => openDocInEditor(doc)}
                      style={{
                        padding: '5px 12px', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer',
                        background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                        color: 'var(--text-secondary)', transition: 'all 0.12s',
                      }}
                      onMouseEnter={(e) => {
                        const b = e.currentTarget as HTMLButtonElement;
                        b.style.borderColor = 'var(--accent)'; b.style.color = 'var(--accent)';
                      }}
                      onMouseLeave={(e) => {
                        const b = e.currentTarget as HTMLButtonElement;
                        b.style.borderColor = 'var(--border)'; b.style.color = 'var(--text-secondary)';
                      }}
                    >
                      Ver no editor
                    </button>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {extracted[doc.id] ? (
                      <span style={{
                        fontSize: 11, fontWeight: 700,
                        color: extracted[doc.id].startsWith('✓') ? '#4ade80' : '#f87171',
                      }}>
                        {extracted[doc.id]}
                      </span>
                    ) : (
                      <button
                        onClick={() => handleExtract(doc)}
                        disabled={extracting === doc.id || !activeContextId}
                        title={!activeContextId ? 'Selecione um contexto no Grafo primeiro' : 'Extrair entidades para o grafo'}
                        style={{
                          padding: '5px 12px', borderRadius: 6, fontSize: 11, fontWeight: 600,
                          cursor: !activeContextId ? 'not-allowed' : extracting === doc.id ? 'default' : 'pointer',
                          opacity: !activeContextId ? 0.4 : 1,
                          background: extracting === doc.id ? 'var(--bg-elevated)' : 'var(--accent-dim)',
                          border: `1px solid ${extracting === doc.id ? 'var(--border)' : 'var(--accent)'}`,
                          color: extracting === doc.id ? 'var(--text-muted)' : 'var(--accent)',
                          transition: 'all 0.12s',
                        }}
                      >
                        {extracting === doc.id ? 'Extraindo...' : 'Extrair para o grafo'}
                      </button>
                    )}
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

// ── Uploaded files section ─────────────────────────────────────
function UploadedFilesTab({ contextId }: { contextId: string | null }) {
  const [docs,        setDocs]        = useState<Document[]>([]);
  const [loading,     setLoading]     = useState(false);
  const [uploadOpen,  setUploadOpen]  = useState(false);
  const [selected,    setSelected]    = useState<Document | null>(null);
  const [confirmDel,  setConfirmDel]  = useState<string | null>(null);
  const [deleting,    setDeleting]    = useState<string | null>(null);
  const { setError } = useStore();
  const mobile = useMobile();

  const load = useCallback(async () => {
    if (!contextId) return;
    setLoading(true);
    try { setDocs(await api.documents.listByContext(contextId)) }
    catch { setDocs([]) }
    finally { setLoading(false) }
  }, [contextId]);

  useEffect(() => { load() }, [load]);

  const handleDelete = useCallback(async (doc: Document, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirmDel !== doc.id) { setConfirmDel(doc.id); return; }
    setConfirmDel(null);
    setDeleting(doc.id);
    try {
      await api.documents.delete(doc.id);
      setDocs((prev) => prev.filter((d) => d.id !== doc.id));
    } catch (err: unknown) {
      setError((err as Error).message ?? 'Erro ao excluir documento');
    } finally {
      setDeleting(null);
    }
  }, [confirmDel, setError]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Toolbar */}
      <div style={{
        padding: '12px 24px', borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', position: 'relative', flexShrink: 0,
        background: 'var(--bg-surface)',
      }}>
        {/* Zona esquerda */}
        <div style={{ flex: 1 }}>
          <ContextSwitcher />
        </div>

        {/* Zona central — botão Enviar arquivo */}
        <div style={{
          position: 'absolute', left: '50%', transform: 'translateX(-50%)',
        }}>
          <button
            onClick={() => setUploadOpen(true)}
            disabled={!contextId}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              padding: '7px 16px',
              background: contextId ? 'var(--accent)' : 'var(--bg-elevated)',
              border: contextId ? 'none' : '1px solid var(--border)',
              borderRadius: 8,
              color: contextId ? '#000' : 'var(--text-muted)',
              fontSize: 12, fontWeight: 700,
              cursor: contextId ? 'pointer' : 'not-allowed',
              opacity: contextId ? 1 : 0.5,
              boxShadow: contextId ? 'var(--shadow-accent)' : 'none',
              minHeight: 38, flexShrink: 0,
              transition: 'all 0.15s',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 5v14M5 12h14" strokeLinecap="round"/>
            </svg>
            {mobile ? 'Enviar' : 'Enviar arquivo'}
          </button>
        </div>

        {/* Zona direita (balanceamento) */}
        <div style={{ flex: 1 }} />
      </div>

      {/* Content */}
      {!contextId ? (
        <div style={{
          flex: 1, display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          gap: 12, color: 'var(--text-muted)',
        }}>
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
          </svg>
          <span style={{ fontSize: 14, textAlign: 'center', maxWidth: 240, lineHeight: 1.5 }}>
            Selecione ou crie um contexto para ver os arquivos
          </span>
        </div>
      ) : (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {loading ? (
            <div style={{ padding: '60px', textAlign: 'center' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" style={{ animation: 'spin 0.8s linear infinite' }}>
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
              </svg>
            </div>
          ) : docs.length === 0 ? (
            <div style={{ padding: '60px 24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
              Nenhum arquivo enviado neste contexto.
            </div>
          ) : mobile ? (
            /* Mobile: cards */
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '12px' }}>
              {docs.map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => setSelected(doc)}
                  style={{
                    background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                    borderRadius: 10, padding: '12px 14px', cursor: 'pointer',
                    display: 'flex', flexDirection: 'column', gap: 8,
                    transition: 'border-color 0.12s',
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--border-hover)' }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--border)' }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <span style={{
                      display: 'inline-block', padding: '2px 7px', borderRadius: 4,
                      background: 'var(--bg-surface)', border: '1px solid var(--border)',
                      color: 'var(--text-muted)', fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
                      flexShrink: 0,
                    }}>
                      {doc.type}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{
                        fontSize: 13, fontWeight: 700, color: 'var(--text-primary)',
                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                      }}>
                        {doc.name}
                      </div>
                    </div>
                    <ApiStatusBadge status={doc.status} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {new Date(doc.uploadedAt).toLocaleDateString('pt-BR')}
                    </span>
                    <button
                      onClick={(e) => handleDelete(doc, e)}
                      disabled={deleting === doc.id}
                      style={{
                        padding: '5px 12px', borderRadius: 6, fontSize: 11, fontWeight: 600, minHeight: 34,
                        cursor: deleting === doc.id ? 'default' : 'pointer',
                        background: confirmDel === doc.id ? '#ef444418' : 'transparent',
                        border: `1px solid ${confirmDel === doc.id ? 'var(--error)' : 'var(--border)'}`,
                        color: confirmDel === doc.id ? 'var(--error)' : 'var(--text-muted)',
                        transition: 'all 0.15s',
                      }}
                    >
                      {deleting === doc.id ? '...' : confirmDel === doc.id ? 'Confirmar?' : 'Excluir'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Desktop: table */
            <table className="data-table">
              <thead>
                <tr>
                  {['Tipo', 'Nome', 'Status', 'Enviado em', ''].map((h, i) => (
                    <th key={i}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {docs.map((doc) => (
                  <tr
                    key={doc.id}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setSelected(doc)}
                  >
                    <td>
                      <span style={{
                        display: 'inline-block', padding: '2px 7px', borderRadius: 4,
                        background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                        color: 'var(--text-muted)', fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
                      }}>
                        {doc.type}
                      </span>
                    </td>
                    <td style={{ maxWidth: 320 }}>
                      <span style={{
                        fontSize: 13, fontWeight: 600, color: 'var(--text-primary)',
                        display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                      }}>
                        {doc.name}
                      </span>
                    </td>
                    <td><ApiStatusBadge status={doc.status} /></td>
                    <td>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {new Date(doc.uploadedAt).toLocaleDateString('pt-BR')}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={(e) => handleDelete(doc, e)}
                        disabled={deleting === doc.id}
                        style={{
                          padding: '4px 12px', borderRadius: 6, fontSize: 11, fontWeight: 600,
                          cursor: deleting === doc.id ? 'default' : 'pointer',
                          background: confirmDel === doc.id ? '#ef444418' : 'transparent',
                          border: `1px solid ${confirmDel === doc.id ? 'var(--error)' : 'var(--border)'}`,
                          color: confirmDel === doc.id ? 'var(--error)' : 'var(--text-muted)',
                          transition: 'all 0.15s', whiteSpace: 'nowrap',
                        }}
                        onMouseEnter={(e) => {
                          if (confirmDel !== doc.id)
                            (e.currentTarget as HTMLButtonElement).style.borderColor = '#ef444460';
                        }}
                        onMouseLeave={(e) => {
                          if (confirmDel !== doc.id)
                            (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)';
                        }}
                      >
                        {deleting === doc.id ? '...' : confirmDel === doc.id ? 'Confirmar?' : 'Excluir'}
                      </button>
                      {confirmDel === doc.id && (
                        <button
                          onClick={(e) => { e.stopPropagation(); setConfirmDel(null); }}
                          style={{
                            marginLeft: 6, padding: '4px 10px', borderRadius: 6, fontSize: 11,
                            background: 'transparent', border: '1px solid var(--border)',
                            color: 'var(--text-muted)', cursor: 'pointer', transition: 'all 0.15s',
                          }}
                        >
                          Cancelar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <DocumentUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        contextId={contextId ?? ''}
        onUploaded={() => { load(); setUploadOpen(false) }}
      />
      <DocumentDetailModal document={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

// ── DocumentsPage ──────────────────────────────────────────────
type DocTab = 'editor' | 'uploaded';

export function DocumentsPage() {
  const { activeContextId } = useStore();
  const [tab, setTab] = useState<DocTab>('editor');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-base)' }}>
      {/* Page header */}
      <div style={{
        padding: '18px 20px 0',
        background: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border)',
        flexShrink: 0,
      }}>
        <div style={{
          fontSize: 18, fontWeight: 800, color: 'var(--text-primary)',
          marginBottom: 14, letterSpacing: -0.4,
        }}>
          Documentos
        </div>
        <div style={{ display: 'flex', gap: 0 }}>
          {([
            { val: 'editor',   label: 'Do Editor' },
            { val: 'uploaded', label: 'Arquivos Enviados' },
          ] as { val: DocTab; label: string }[]).map(({ val, label }) => (
            <button
              key={val}
              onClick={() => setTab(val)}
              style={{
                padding: '9px 18px',
                fontSize: 13, fontWeight: tab === val ? 700 : 500,
                background: 'transparent', border: 'none',
                borderBottom: tab === val ? '2px solid var(--accent)' : '2px solid transparent',
                color: tab === val ? 'var(--accent)' : 'var(--text-muted)',
                cursor: 'pointer', transition: 'all 0.15s',
                marginBottom: -1,
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        {tab === 'editor'
          ? <EditorDocsTab />
          : <UploadedFilesTab contextId={activeContextId} />
        }
      </div>
    </div>
  );
}
