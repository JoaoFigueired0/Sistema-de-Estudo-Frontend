import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../../lib/api';

const backdrop = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit:    { opacity: 0 },
};

const modal = {
  initial:    { opacity: 0, scale: 0.95, y: 16 },
  animate:    { opacity: 1, scale: 1,    y: 0  },
  exit:       { opacity: 0, scale: 0.95, y: 16 },
  transition: { type: 'spring', damping: 28, stiffness: 300 },
};

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPTED  = ['.pdf', '.txt', '.md', '.docx'];

function fmtSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

type FileStatus = 'pending' | 'uploading' | 'done' | 'error';

interface FileEntry {
  file: File;
  status: FileStatus;
  error?: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  contextId: string;
  onUploaded: () => void;
}

export function DocumentUploadModal({ open, onClose, contextId, onUploaded }: Props) {
  const [entries, setEntries]   = useState<FileEntry[]>([]);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [done, setDone]         = useState(false);
  const inputRef                = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setEntries([]);
    setDragging(false);
    setUploading(false);
    setDone(false);
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !uploading) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, uploading]);

  function addFiles(fileList: FileList | File[]) {
    const incoming = Array.from(fileList);
    const next: FileEntry[] = [];

    for (const f of incoming) {
      const ext = '.' + f.name.split('.').pop()?.toLowerCase();
      if (!ACCEPTED.includes(ext)) continue;
      if (f.size > MAX_BYTES) {
        next.push({ file: f, status: 'error', error: 'Excede 10 MB' });
      } else {
        next.push({ file: f, status: 'pending' });
      }
    }

    setEntries((prev) => {
      const existingNames = new Set(prev.map((e) => e.file.name));
      return [...prev, ...next.filter((e) => !existingNames.has(e.file.name))];
    });
  }

  function removeEntry(index: number) {
    setEntries((prev) => prev.filter((_, i) => i !== index));
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) addFiles(e.target.files);
    e.target.value = '';
  }

  async function handleUpload() {
    const pending = entries.filter((e) => e.status === 'pending');
    if (pending.length === 0) return;
    setUploading(true);

    let uploaded = 0;

    for (let i = 0; i < entries.length; i++) {
      if (entries[i].status !== 'pending') continue;

      setEntries((prev) => prev.map((e, idx) => idx === i ? { ...e, status: 'uploading' } : e));

      try {
        await api.documents.upload(entries[i].file, contextId);
        uploaded++;
        setEntries((prev) => prev.map((e, idx) => idx === i ? { ...e, status: 'done' } : e));
      } catch (err: unknown) {
        setEntries((prev) => prev.map((e, idx) =>
          idx === i ? { ...e, status: 'error', error: (err as Error).message } : e
        ));
      }
    }

    setUploading(false);
    if (uploaded > 0) onUploaded();
    setDone(true);
  }

  const pendingCount   = entries.filter((e) => e.status === 'pending').length;
  const hasAnyPending  = pendingCount > 0;
  const allSettled     = entries.length > 0 && entries.every((e) => e.status === 'done' || e.status === 'error');

  const STATUS_COLOR: Record<FileStatus, string> = {
    pending:   'var(--text-muted)',
    uploading: '#eab308',
    done:      '#22c55e',
    error:     '#f87171',
  };

  const STATUS_LABEL: Record<FileStatus, string> = {
    pending:   'aguardando',
    uploading: 'enviando...',
    done:      'concluído',
    error:     'erro',
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            {...backdrop}
            style={{
              position: 'fixed', inset: 0,
              background: 'rgba(0,0,0,0.6)',
              backdropFilter: 'blur(4px)',
              zIndex: 60,
            }}
            onClick={!uploading ? onClose : undefined}
          />

          <motion.div
            {...modal}
            style={{
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: 500,
              maxWidth: 'calc(100vw - 32px)',
              maxHeight: '85vh',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              zIndex: 70,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: '14px 18px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexShrink: 0,
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>
                  Enviar Documentos
                </div>
                {entries.length > 0 && (
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                    {entries.length} arquivo{entries.length > 1 ? 's' : ''} selecionado{entries.length > 1 ? 's' : ''}
                  </div>
                )}
              </div>
              <button
                onClick={!uploading ? onClose : undefined}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: uploading ? 'not-allowed' : 'pointer', fontSize: 20 }}
              >
                ×
              </button>
            </div>

            {/* Body */}
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', flex: 1 }}>
              {/* Drop zone */}
              <div
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => !uploading && inputRef.current?.click()}
                style={{
                  border: `2px dashed ${dragging ? 'var(--accent)' : 'var(--border)'}`,
                  borderRadius: 8,
                  background: dragging ? 'var(--accent-dim)' : 'var(--bg-elevated)',
                  padding: '24px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 8,
                  cursor: uploading ? 'not-allowed' : 'pointer',
                  transition: 'border-color 0.15s, background 0.15s',
                  flexShrink: 0,
                }}
              >
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)', textAlign: 'center' }}>
                  Arraste arquivos ou clique para selecionar
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  .pdf · .txt · .md · .docx · máx. 10 MB por arquivo
                </span>
                <input
                  ref={inputRef}
                  type="file"
                  accept=".pdf,.txt,.md,.docx"
                  multiple
                  style={{ display: 'none' }}
                  onChange={handleInputChange}
                />
              </div>

              {/* File list */}
              {entries.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {entries.map((entry, i) => (
                    <div
                      key={entry.file.name + i}
                      style={{
                        padding: '9px 12px',
                        background: 'var(--bg-elevated)',
                        border: '1px solid var(--border)',
                        borderRadius: 6,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                      </svg>

                      <span style={{ flex: 1, fontSize: 12, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {entry.file.name}
                      </span>

                      <span style={{ fontSize: 11, color: 'var(--text-muted)', flexShrink: 0 }}>
                        {fmtSize(entry.file.size)}
                      </span>

                      <span style={{
                        fontSize: 10,
                        fontWeight: 600,
                        color: STATUS_COLOR[entry.status],
                        flexShrink: 0,
                        minWidth: 64,
                        textAlign: 'right',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                      }}>
                        {entry.status === 'uploading' && (
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{ animation: 'spin 0.8s linear infinite' }}>
                            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                          </svg>
                        )}
                        {STATUS_LABEL[entry.status]}
                      </span>

                      {entry.status === 'pending' && !uploading && (
                        <button
                          onClick={() => removeEntry(i)}
                          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 16, lineHeight: 1, padding: '0 2px', flexShrink: 0 }}
                        >
                          ×
                        </button>
                      )}

                      {entry.error && (
                        <span style={{ fontSize: 10, color: '#f87171', flexShrink: 0, maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={entry.error}>
                          {entry.error}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Done summary */}
              {done && allSettled && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{
                    padding: '12px 14px',
                    background: '#00e5ff11',
                    border: '1px solid #00e5ff33',
                    borderRadius: 8,
                    fontSize: 13,
                    color: 'var(--accent)',
                    fontWeight: 600,
                  }}
                >
                  {entries.filter((e) => e.status === 'done').length} de {entries.length} arquivo{entries.length > 1 ? 's' : ''} enviado{entries.filter((e) => e.status === 'done').length > 1 ? 's' : ''}. Extração em andamento.
                </motion.div>
              )}
            </div>

            {/* Footer */}
            <div
              style={{
                padding: '12px 18px',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                gap: 10,
                justifyContent: 'flex-end',
                flexShrink: 0,
              }}
            >
              <button
                onClick={!uploading ? onClose : undefined}
                style={{
                  padding: '8px 18px',
                  background: 'none',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  color: 'var(--text-secondary)',
                  fontSize: 13,
                  cursor: uploading ? 'not-allowed' : 'pointer',
                  opacity: uploading ? 0.5 : 1,
                }}
              >
                {allSettled ? 'Fechar' : 'Cancelar'}
              </button>

              {!allSettled && (
                <button
                  onClick={handleUpload}
                  disabled={!hasAnyPending || uploading}
                  style={{
                    padding: '8px 22px',
                    background: !hasAnyPending || uploading ? 'var(--border)' : 'var(--accent)',
                    border: 'none',
                    borderRadius: 6,
                    color: !hasAnyPending || uploading ? 'var(--text-muted)' : '#000',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: !hasAnyPending || uploading ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  {uploading && (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{ animation: 'spin 0.8s linear infinite' }}>
                      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                    </svg>
                  )}
                  {uploading
                    ? `Enviando ${entries.filter(e => e.status === 'done').length + 1}/${pendingCount + entries.filter(e => e.status === 'done').length}...`
                    : `Enviar ${pendingCount} arquivo${pendingCount > 1 ? 's' : ''}`}
                </button>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
