import { useCallback, useEffect, useRef, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import { StarterKit } from '@tiptap/starter-kit'
import { Placeholder } from '@tiptap/extension-placeholder'
import { Underline } from '@tiptap/extension-underline'
import { Link } from '@tiptap/extension-link'

import {
  MODALITIES, MODALITY_COLORS,
  loadEditorDocs, upsertEditorDoc,
  type Modality, type SavedDoc,
} from '../../lib/editorDocs'
import { useStore } from '../../lib/store'
import { api } from '../../lib/api'

// ── Slash block types ──────────────────────────────────────────
interface SlashItem {
  label: string
  description: string
  icon: string
  action: (editor: ReturnType<typeof useEditor>) => void
}

const SLASH_ITEMS: SlashItem[] = [
  { label: 'Título 1',              description: 'Título grande (H1)',  icon: 'H1',  action: (e) => e?.chain().focus().toggleHeading({ level: 1 }).run() },
  { label: 'Título 2',              description: 'Título médio (H2)',   icon: 'H2',  action: (e) => e?.chain().focus().toggleHeading({ level: 2 }).run() },
  { label: 'Título 3',              description: 'Título pequeno (H3)', icon: 'H3',  action: (e) => e?.chain().focus().toggleHeading({ level: 3 }).run() },
  { label: 'Parágrafo',             description: 'Texto comum',         icon: '¶',   action: (e) => e?.chain().focus().setParagraph().run() },
  { label: 'Lista com marcadores',  description: 'Lista não ordenada',  icon: '•',   action: (e) => e?.chain().focus().toggleBulletList().run() },
  { label: 'Lista numerada',        description: 'Lista ordenada',      icon: '1.', action: (e) => e?.chain().focus().toggleOrderedList().run() },
  { label: 'Citação',               description: 'Bloco de citação',    icon: '❝',  action: (e) => e?.chain().focus().toggleBlockquote().run() },
  { label: 'Código',                description: 'Bloco de código',     icon: '<>', action: (e) => e?.chain().focus().toggleCodeBlock().run() },
  { label: 'Divisor',               description: 'Linha horizontal',    icon: '—',  action: (e) => e?.chain().focus().setHorizontalRule().run() },
]

// ── BubbleMenu button ──────────────────────────────────────────
function BubBtn({ active, onClick, title, children }: {
  active?: boolean; onClick: () => void; title: string; children: React.ReactNode
}) {
  return (
    <button
      onMouseDown={(e) => { e.preventDefault(); onClick() }}
      title={title}
      style={{
        padding: '4px 8px',
        background: active ? 'var(--accent)' : 'transparent',
        border: 'none', borderRadius: 4,
        color: active ? '#000' : 'var(--text-primary)',
        fontSize: 12, fontWeight: 600, cursor: 'pointer', lineHeight: 1, transition: 'all 0.1s',
      }}
    >{children}</button>
  )
}

// ── Slash menu ─────────────────────────────────────────────────
function SlashMenu({ items, selectedIndex, onSelect, position }: {
  items: SlashItem[]; selectedIndex: number; onSelect: (item: SlashItem) => void
  position: { top: number; left: number }
}) {
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  useEffect(() => { itemRefs.current[selectedIndex]?.scrollIntoView({ block: 'nearest' }) }, [selectedIndex])

  return (
    <div style={{
      position: 'fixed', top: position.top, left: position.left, zIndex: 1000,
      background: 'var(--bg-elevated)', border: '1px solid var(--border)',
      borderRadius: 10, padding: 4, minWidth: 240,
      boxShadow: '0 8px 32px rgba(0,0,0,0.6)', maxHeight: 320, overflowY: 'auto',
    }}>
      <div style={{ padding: '4px 8px 6px', fontSize: 10, color: 'var(--text-muted)', letterSpacing: 0.8, textTransform: 'uppercase' }}>
        Blocos
      </div>
      {items.map((item, i) => (
        <button
          key={item.label}
          ref={(el) => { itemRefs.current[i] = el }}
          onMouseDown={(e) => { e.preventDefault(); onSelect(item) }}
          style={{
            display: 'flex', alignItems: 'center', gap: 10, width: '100%',
            padding: '7px 8px',
            background: i === selectedIndex ? 'var(--accent-dim)' : 'transparent',
            border: i === selectedIndex ? '1px solid var(--accent)' : '1px solid transparent',
            borderRadius: 6,
            color: i === selectedIndex ? 'var(--accent)' : 'var(--text-primary)',
            cursor: 'pointer', textAlign: 'left', transition: 'all 0.1s',
          }}
        >
          <span style={{
            width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'var(--bg-surface)', border: '1px solid var(--border)',
            borderRadius: 5, fontSize: 10, fontWeight: 700, color: 'var(--text-secondary)',
            flexShrink: 0, fontFamily: 'monospace',
          }}>{item.icon}</span>
          <div>
            <div style={{ fontSize: 13, fontWeight: 500 }}>{item.label}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{item.description}</div>
          </div>
        </button>
      ))}
    </div>
  )
}


// ── Link modal ─────────────────────────────────────────────────
function LinkModal({ onConfirm, onClose }: { onConfirm: (url: string) => void; onClose: () => void }) {
  const [url, setUrl] = useState('')
  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000 }}
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 12, padding: 24, width: 340, boxShadow: '0 12px 40px rgba(0,0,0,0.6)' }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, color: 'var(--text-primary)' }}>Inserir link</div>
        <input
          autoFocus value={url} onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') onConfirm(url); if (e.key === 'Escape') onClose() }}
          placeholder="https://..."
          style={{ width: '100%', padding: '8px 12px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-primary)', fontSize: 13, outline: 'none', marginBottom: 14 }}
        />
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{ padding: '6px 14px', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-secondary)', fontSize: 12, cursor: 'pointer' }}>
            Cancelar
          </button>
          <button onClick={() => onConfirm(url)} style={{ padding: '6px 14px', background: 'var(--accent)', border: 'none', borderRadius: 6, color: '#000', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
            Inserir
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Main EditorTab ─────────────────────────────────────────────
export function EditorTab() {
  const {
    pendingEditorDoc, clearPendingEditorDoc, setNotification,
    activeContextId, graphData, setGraphData,
  } = useStore()

  const [title, setTitle]               = useState('')
  const [modality, setModality]         = useState<Modality | null>(null)
  const [currentDocId, setCurrentDocId] = useState<string | null>(null)
  const [slashOpen, setSlashOpen]       = useState(false)
  const [slashPos, setSlashPos]         = useState({ top: 0, left: 0 })
  const [slashIndex, setSlashIndex]     = useState(0)
  const [linkModalOpen, setLinkModalOpen] = useState(false)
  const slashRangeRef = useRef<{ from: number; to: number } | null>(null)

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Link.configure({ openOnClick: false }),
      Placeholder.configure({ placeholder: 'Escreva ou pressione "/" para inserir um bloco…' }),
    ],
    content: '',
  })

  // ── Load doc when navigated from Documentos panel ─────────
  useEffect(() => {
    if (!pendingEditorDoc || !editor) return
    setTitle(pendingEditorDoc.title)
    setModality(pendingEditorDoc.modality)
    setCurrentDocId(pendingEditorDoc.id)
    editor.commands.setContent(pendingEditorDoc.content || '', { emitUpdate: false })
    clearPendingEditorDoc()
  }, [pendingEditorDoc, editor, clearPendingEditorDoc])

  // ── Slash detection ────────────────────────────────────────
  useEffect(() => {
    if (!editor) return
    const check = () => {
      const { $from } = editor.state.selection
      const lineText = $from.nodeBefore?.text ?? ''
      if (lineText.endsWith('/')) {
        const coords = editor.view.coordsAtPos($from.pos)
        setSlashPos({ top: coords.bottom + 6, left: coords.left })
        setSlashIndex(0)
        slashRangeRef.current = { from: $from.pos - 1, to: $from.pos }
        setSlashOpen(true)
      } else {
        setSlashOpen(false)
      }
    }
    editor.on('update', check)
    return () => { editor.off('update', check) }
  }, [editor])

  // ── Slash keyboard navigation ──────────────────────────────
  useEffect(() => {
    if (!slashOpen) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown')  { e.preventDefault(); setSlashIndex((i) => Math.min(i + 1, SLASH_ITEMS.length - 1)) }
      else if (e.key === 'ArrowUp')   { e.preventDefault(); setSlashIndex((i) => Math.max(i - 1, 0)) }
      else if (e.key === 'Enter')     { e.preventDefault(); handleSlashSelect(SLASH_ITEMS[slashIndex]) }
      else if (e.key === 'Escape')    { setSlashOpen(false) }
    }
    window.addEventListener('keydown', handler, true)
    return () => window.removeEventListener('keydown', handler, true)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slashOpen, slashIndex])

  const handleSlashSelect = useCallback((item: SlashItem) => {
    if (!editor || !slashRangeRef.current) return
    const { from, to } = slashRangeRef.current
    editor.chain().focus().deleteRange({ from, to }).run()
    item.action(editor)
    setSlashOpen(false)
  }, [editor])

  // ── Save + auto-extract ────────────────────────────────────
  const handleSave = useCallback(async () => {
    if (!editor) return

    const existing = currentDocId ? loadEditorDocs().find((d) => d.id === currentDocId) : null
    const doc: SavedDoc = {
      id: currentDocId ?? Date.now().toString(),
      title,
      modality,
      content: editor.getHTML(),
      savedAt: new Date().toISOString(),
      inBoard: existing?.inBoard ?? false,
    }
    upsertEditorDoc(doc)
    setCurrentDocId(doc.id)

    // Auto-extract to graph if a context is active
    const plainText = editor.getText().trim()
    if (activeContextId && plainText.length >= 30) {
      setNotification('Extraindo para o grafo...')
      try {
        const result = await api.extract.run(plainText, activeContextId)
        if (graphData) {
          const existingIds  = new Set(graphData.entities.map((e) => e.id))
          const existingEdge = new Set(graphData.edges.map((e) => e.id))
          setGraphData({
            entities: [...graphData.entities, ...result.entities.filter((e) => !existingIds.has(e.id))],
            edges:    [...graphData.edges,    ...result.edges.filter((e) => !existingEdge.has(e.id))],
          })
        }
        const n = result.entities.length
        setNotification(`Salvo · ${n} entidade${n !== 1 ? 's' : ''} adicionada${n !== 1 ? 's' : ''} ao grafo`)
      } catch {
        setNotification(`Documento "${title || 'Sem título'}" salvo`)
      }
    } else if (activeContextId && plainText.length < 30) {
      setNotification(`Documento salvo (texto curto demais para extrair)`)
    } else {
      setNotification(`Documento salvo · Selecione um contexto no Grafo para extrair`)
    }

    setTimeout(() => setNotification(null), 3500)
  }, [editor, title, modality, currentDocId, activeContextId, graphData, setGraphData, setNotification])

  // ── Link ───────────────────────────────────────────────────
  const handleLinkConfirm = useCallback((url: string) => {
    if (!editor || !url) return
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
    setLinkModalOpen(false)
  }, [editor])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-base)', overflow: 'hidden' }}>

      {/* ── Document header ───────────────────────────────── */}
      <div style={{ maxWidth: 760, width: '100%', margin: '0 auto', padding: '40px 32px 0', flexShrink: 0 }}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Sem título"
          style={{
            width: '100%', background: 'transparent', border: 'none', outline: 'none',
            fontSize: 36, fontWeight: 800, lineHeight: 1.2, marginBottom: 16, letterSpacing: -0.5,
            color: title ? 'var(--text-primary)' : 'var(--text-muted)',
          }}
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)', marginRight: 4 }}>Modalidade:</span>
          {MODALITIES.map((m) => {
            const c = MODALITY_COLORS[m]
            const active = modality === m
            return (
              <button
                key={m}
                onClick={() => setModality(active ? null : m)}
                style={{
                  padding: '4px 12px', borderRadius: 20, fontSize: 12, cursor: 'pointer', transition: 'all 0.15s',
                  fontWeight: active ? 600 : 400,
                  border: active ? `1px solid ${c.border}` : '1px solid var(--border)',
                  background: active ? c.bg : 'transparent',
                  color: active ? c.color : 'var(--text-secondary)',
                }}
              >{m}</button>
            )
          })}
        </div>

        <div style={{ height: 1, background: 'var(--border)' }} />
      </div>

      {/* ── Editor ────────────────────────────────────────── */}
      <div style={{ flex: 1, overflowY: 'auto', maxWidth: 760, width: '100%', margin: '0 auto', padding: '0 32px 80px' }}>
        {editor && (
          <BubbleMenu editor={editor}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 2,
              background: 'var(--bg-elevated)', border: '1px solid var(--border)',
              borderRadius: 8, padding: '4px 6px', boxShadow: '0 4px 20px rgba(0,0,0,0.6)',
            }}>
              <BubBtn active={editor.isActive('bold')}      onClick={() => editor.chain().focus().toggleBold().run()}      title="Negrito"><strong>B</strong></BubBtn>
              <BubBtn active={editor.isActive('italic')}    onClick={() => editor.chain().focus().toggleItalic().run()}    title="Itálico"><em>I</em></BubBtn>
              <BubBtn active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()} title="Sublinhado"><span style={{ textDecoration: 'underline' }}>U</span></BubBtn>
              <div style={{ width: 1, height: 16, background: 'var(--border)', margin: '0 4px' }} />
              <BubBtn
                active={editor.isActive('link')}
                onClick={() => editor.isActive('link') ? editor.chain().focus().unsetLink().run() : setLinkModalOpen(true)}
                title="Link"
              >🔗</BubBtn>
            </div>
          </BubbleMenu>
        )}
        <div className="notion-editor">
          <EditorContent editor={editor} />
        </div>
      </div>

      {/* ── Save button ───────────────────────────────────── */}
      <div style={{ position: 'absolute', bottom: 24, right: 32 }}>
        <button
          onClick={handleSave}
          style={{
            display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px',
            background: 'var(--accent)', border: 'none', borderRadius: 10,
            color: '#000', fontSize: 13, fontWeight: 700, cursor: 'pointer',
            boxShadow: '0 4px 20px rgba(0,229,255,0.25)',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
            <polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>
          </svg>
          Salvar documento
        </button>
      </div>

      {/* ── Slash menu ────────────────────────────────────── */}
      {slashOpen && (
        <SlashMenu items={SLASH_ITEMS} selectedIndex={slashIndex} onSelect={handleSlashSelect} position={slashPos} />
      )}

      {/* ── Modals ────────────────────────────────────────── */}
      {linkModalOpen && <LinkModal onConfirm={handleLinkConfirm} onClose={() => setLinkModalOpen(false)} />}
    </div>
  )
}
