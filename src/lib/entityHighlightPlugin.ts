import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import type { Node } from '@tiptap/pm/model'
import type { MutableRefObject } from 'react'
import type { Entity } from './api'

export const entityHighlightKey = new PluginKey<DecorationSet>('entityHighlight')

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function buildDecorations(doc: Node, entities: Entity[]): DecorationSet {
  const decos: Decoration[] = []
  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return
    for (const entity of entities) {
      if (entity.name.length < 3) continue
      const re = new RegExp(`(?<![\\w])${escape(entity.name)}(?![\\w])`, 'gi')
      let m: RegExpExecArray | null
      while ((m = re.exec(node.text)) !== null) {
        decos.push(
          Decoration.inline(pos + m.index, pos + m.index + m[0].length, {
            class: `entity-hl entity-hl--${entity.type}`,
            'data-entity-id': entity.id,
            title: `${entity.type}: ${entity.name}`,
          })
        )
      }
    }
  })
  return DecorationSet.create(doc, decos)
}

export function createEntityHighlightPlugin(entitiesRef: MutableRefObject<Entity[]>): Plugin {
  return new Plugin<DecorationSet>({
    key: entityHighlightKey,
    state: {
      init(_, { doc }) {
        return buildDecorations(doc, entitiesRef.current)
      },
      apply(tr, old, _, { doc }) {
        return tr.getMeta(entityHighlightKey) || tr.docChanged
          ? buildDecorations(doc, entitiesRef.current)
          : old
      },
    },
    props: {
      decorations(state) {
        return this.getState(state)
      },
    },
  })
}
