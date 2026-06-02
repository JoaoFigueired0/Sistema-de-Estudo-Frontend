import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useEditor, EditorContent, Extension } from '@tiptap/react'
import { StarterKit } from '@tiptap/starter-kit'
import { Placeholder } from '@tiptap/extension-placeholder'
import { useStore } from '../../lib/store'
import { api, type ExtractionResult } from '../../lib/api'
import { createEntityHighlightPlugin, entityHighlightKey } from '../../lib/entityHighlightPlugin'

interface Props {
  sessionKey: string
  initialContent: string
  onChange: (html: string) => void
  contextId: string
  placeholder?: string
}

function ToolbarBtn({
  active,
  onClick,
  title,
  children,
}: {
  active?: boolean
  onClick: () => void
  title: string
  children: React.ReactNode
}) {
  return (
    <button
      onMouseDown={(e) => { e.preventDefault(); onClick() }}
      title={title}
      style={{
        padding: '3px 7px',
        background: active ? 'var(--accent-dim)' : 'transparent',
        border: active ? '1px solid var(--accent)' : '1px solid transparent',
        borderRadius: 4,
        color: active ? 'var(--accent)' : 'var(--text-secondary)',
        fontSize: 12,
        cursor: 'pointer',
        lineHeight: 1.4,
        fontWeight: active ? 700 : 400,
      }}
    >
      {children}
    </button>
  )
}

export function RichNoteEditor({ sessionKey, initialContent, onChange, contextId, placeholder }: Props) {
  const { graphData, setGraphData, setSelectedNodeId, setNotification } = useStore()
  const entities = graphData?.entities ?? []
  const entitiesRef = useRef(entities)
  entitiesRef.current = entities

  const [extracting, setExtracting] = useState(false)

  const EntityHighlight = useMemo(
    () =>
      Extension.create({
        name: 'entityHighlight',
        addProseMirrorPlugins() {
          return [createEntityHighlightPlugin(entitiesRef)]
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: placeholder ?? 'Escreva aqui...' }),
      EntityHighlight,
    ],
    content: initialContent || '',
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  })

  // Reset content when session changes (different entity or context)
  const prevKeyRef = useRef(sessionKey)
  const initializedRef = useRef(false)

  useEffect(() => {
    if (sessionKey !== prevKeyRef.current) {
      prevKeyRef.current = sessionKey
      initializedRef.current = false
    }
  }, [sessionKey])

  // Populate editor once per session after API content loads
  useEffect(() => {
    if (!editor || initializedRef.current) return
    if (!initialContent && initialContent !== '') return
    initializedRef.current = true
    editor.commands.setContent(initialContent || '', { emitUpdate: false })
  }, [initialContent, editor])

  // Re-run entity decorations when graph entities change
  useEffect(() => {
    if (!editor) return
    const { tr } = editor.state
    tr.setMeta(entityHighlightKey, true)
    editor.view.dispatch(tr)
  }, [entities, editor])

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      const el = (e.target as HTMLElement).closest('[data-entity-id]') as HTMLElement | null
      if (el) {
        e.preventDefault()
        setSelectedNodeId(el.getAttribute('data-entity-id'))
      }
    },
    [setSelectedNodeId]
  )

  const handleExtract = useCallback(async () => {
    if (!editor || extracting) return
    const text = editor.getText()
    if (text.trim().length < 10) return

    setExtracting(true)
    try {
      const result: ExtractionResult = await api.extract.run(text, contextId)
      if (graphData) {
        const existingEntityIds = new Set(graphData.entities.map((e) => e.id))
        const existingEdgeIds = new Set(graphData.edges.map((e) => e.id))
        setGraphData({
          entities: [
            ...graphData.entities,
            ...result.entities.filter((e) => !existingEntityIds.has(e.id)),
          ],
          edges: [
            ...graphData.edges,
            ...result.edges.filter((e) => !existingEdgeIds.has(e.id)),
          ],
        })
      }
      const n = result.entities.length
      setNotification(
        n > 0
          ? `${n} entidade${n > 1 ? 's' : ''} extraída${n > 1 ? 's' : ''} para o grafo`
          : 'Nenhuma entidade nova encontrada'
      )
      setTimeout(() => setNotification(null), 3000)
    } catch {
      setNotification('Erro ao extrair entidades')
      setTimeout(() => setNotification(null), 3000)
    } finally {
      setExtracting(false)
    }
  }, [editor, extracting, contextId, graphData, setGraphData, setNotification])

  if (!editor) return null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      {/* Toolbar */}
      <div
        style={{
          display: 'flex',
          gap: 2,
          padding: '4px 6px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderBottom: 'none',
          borderRadius: '6px 6px 0 0',
          flexWrap: 'wrap',
        }}
      >
        <ToolbarBtn active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} title="Negrito (Ctrl+B)">
          <strong>B</strong>
        </ToolbarBtn>
        <ToolbarBtn active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} title="Itálico (Ctrl+I)">
          <em>I</em>
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('heading', { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          title="Título"
        >
          H2
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('heading', { level: 3 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          title="Subtítulo"
        >
          H3
        </ToolbarBtn>
        <ToolbarBtn active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Lista">
          •≡
        </ToolbarBtn>
        <ToolbarBtn active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Lista numerada">
          1≡
        </ToolbarBtn>
        <ToolbarBtn active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()} title="Citação">
          ❝
        </ToolbarBtn>
        <ToolbarBtn active={editor.isActive('code')} onClick={() => editor.chain().focus().toggleCode().run()} title="Código inline">
          {'<>'}
        </ToolbarBtn>
      </div>

      {/* Editor area */}
      <div
        className="rich-note-editor"
        onClick={handleClick}
        style={{ flex: 1, overflowY: 'auto' }}
      >
        <EditorContent editor={editor} />
      </div>

      {/* Extract button */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          paddingTop: 8,
          borderTop: '1px solid var(--border)',
          marginTop: 8,
        }}
      >
        <button
          onClick={handleExtract}
          disabled={extracting}
          style={{
            padding: '5px 14px',
            background: extracting ? 'var(--bg-elevated)' : 'var(--accent-dim)',
            border: `1px solid ${extracting ? 'var(--border)' : 'var(--accent)'}`,
            borderRadius: 5,
            color: extracting ? 'var(--text-muted)' : 'var(--accent)',
            fontSize: 11,
            fontWeight: 600,
            cursor: extracting ? 'default' : 'pointer',
            letterSpacing: 0.3,
          }}
        >
          {extracting ? 'Extraindo...' : '⟡ Extrair para o Grafo'}
        </button>
      </div>
    </div>
  )
}
