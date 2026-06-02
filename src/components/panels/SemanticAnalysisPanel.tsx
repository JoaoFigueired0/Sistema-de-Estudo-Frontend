/**
 * SemanticAnalysisPanel
 *
 * Exibe a análise semântica completa de uma passagem bíblica no idioma original.
 * Aparece no EntityPanel para nós do tipo referencia_biblica e palavra_original.
 *
 * Fluxo:
 *   1. Botão "Analisar no original" → chama api.biblical.analyze()
 *   2. Resultado exibido em 5 abas: Texto · Morfologia · Contexto · Tensões · Síntese
 */

import { useState, useEffect, useCallback } from 'react';
import { api, type BiblicalSemanticAnalysis, type AnalyzedWord } from '../../lib/api';

// ── Tipos e constantes ────────────────────────────────────────────────────────

type Tab = 'texto' | 'morfologia' | 'contexto' | 'tensoes' | 'sintese';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'texto',      label: 'Texto'     },
  { id: 'morfologia', label: 'Morfologia'},
  { id: 'contexto',   label: 'Contexto'  },
  { id: 'tensoes',    label: 'Tensões'   },
  { id: 'sintese',    label: 'Síntese'   },
];

const LANG_LABEL: Record<string, string> = {
  hebraico: 'Hebraico Bíblico',
  aramaico:  'Aramaico Bíblico',
  grego:     'Grego Koiné',
};

const GENRE_LABEL: Record<string, string> = {
  narrativa: 'Narrativa', poesia: 'Poesia', epístola: 'Epístola',
  profecia: 'Profecia', lei: 'Lei', sabedoria: 'Sabedoria',
  apocalipse: 'Apocalipse', discurso: 'Discurso',
};

// ── Sub-componentes internos ─────────────────────────────────────────────────

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <span style={{
      fontSize: 9, fontWeight: 700, letterSpacing: 1.2, textTransform: 'uppercase',
      color: 'var(--text-muted)', display: 'block', marginBottom: 6,
    }}>
      {children}
    </span>
  );
}

function Prose({ text }: { text: string }) {
  if (!text) return null;
  return (
    <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
      {text}
    </p>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      background: 'var(--bg-elevated)', border: '1px solid var(--border)',
      borderRadius: 8, padding: '10px 12px',
    }}>
      {children}
    </div>
  );
}

// ── Aba: Texto Original ───────────────────────────────────────────────────────

function TabTexto({ a }: { a: BiblicalSemanticAnalysis }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Idioma badge */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{
          fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 4,
          background: 'var(--accent-subtle)', border: '1px solid var(--accent-dim)',
          color: 'var(--accent)',
        }}>
          {LANG_LABEL[a.language] ?? a.language}
        </span>
        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
          {a.sources.strongs} palavras via Strong · {a.sources.llm} via IA
        </span>
      </div>

      {/* Texto original */}
      <Card>
        <SectionLabel>Texto original</SectionLabel>
        <p style={{
          margin: 0, fontSize: 18, fontWeight: 600, lineHeight: 1.6,
          fontFamily: 'serif', color: 'var(--text-primary)',
          direction: a.language === 'hebraico' || a.language === 'aramaico' ? 'rtl' : 'ltr',
          wordBreak: 'break-word',
        }}>
          {a.original_text}
        </p>
      </Card>

      {/* Transliteração */}
      {a.transliteration && (
        <Card>
          <SectionLabel>Transliteração</SectionLabel>
          <p style={{
            margin: 0, fontSize: 13, color: 'var(--text-secondary)',
            fontStyle: 'italic', fontFamily: 'serif', lineHeight: 1.6,
          }}>
            {a.transliteration}
          </p>
        </Card>
      )}

      {/* Sintaxe */}
      {(a.syntax.structure || a.syntax.untranslatable_elements) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <SectionLabel>Observações sintáticas</SectionLabel>
          {a.syntax.structure && <Prose text={a.syntax.structure} />}
          {a.syntax.word_order_significance && (
            <>
              <SectionLabel>Ordem das palavras</SectionLabel>
              <Prose text={a.syntax.word_order_significance} />
            </>
          )}
          {a.syntax.untranslatable_elements && (
            <Card>
              <SectionLabel>O que se perde na tradução</SectionLabel>
              <Prose text={a.syntax.untranslatable_elements} />
            </Card>
          )}
          {a.syntax.key_particles && (
            <>
              <SectionLabel>Partículas com peso semântico</SectionLabel>
              <Prose text={a.syntax.key_particles} />
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ── Aba: Morfologia ───────────────────────────────────────────────────────────

function WordCard({ word }: { word: AnalyzedWord }) {
  const [expanded, setExpanded] = useState(false);

  const grammarParts: string[] = [];
  const g = word.grammar;
  if (g.class)   grammarParts.push(g.class);
  if (g.tense)   grammarParts.push(g.tense);
  if (g.voice)   grammarParts.push(g.voice);
  if (g.mood)    grammarParts.push(g.mood);
  if (g.person)  grammarParts.push(`${g.person} p.`);
  if (g.case)    grammarParts.push(g.case);
  if (g.gender)  grammarParts.push(g.gender);
  if (g.number)  grammarParts.push(g.number);
  if (g.binyan)  grammarParts.push(g.binyan);
  if (g.state)   grammarParts.push(`estado ${g.state}`);

  return (
    <div style={{
      background: 'var(--bg-elevated)', border: '1px solid var(--border)',
      borderRadius: 8, overflow: 'hidden',
    }}>
      {/* Cabeçalho clicável */}
      <button
        onClick={() => setExpanded((v) => !v)}
        style={{
          display: 'flex', alignItems: 'center', gap: 10,
          width: '100%', padding: '9px 11px',
          background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left',
        }}
      >
        {/* Palavra original */}
        <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--accent)', fontFamily: 'serif', flexShrink: 0 }}>
          {word.original}
        </span>

        {/* Transliteração */}
        <span style={{ fontSize: 11, color: 'var(--text-muted)', fontStyle: 'italic', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {word.transliteration}
        </span>

        {/* Strong badge */}
        {word.strong_number && (
          <span style={{
            fontSize: 9, fontWeight: 700, padding: '1px 6px', borderRadius: 4, flexShrink: 0,
            background: 'var(--accent-subtle)', border: '1px solid var(--accent-dim)', color: 'var(--accent)',
          }}>
            {word.strong_number}
          </span>
        )}

        {/* Toggle chevron */}
        <svg width="10" height="10" viewBox="0 0 12 12" fill="none" style={{ transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s', flexShrink: 0 }}>
          <path d="M2 4l4 4 4-4" stroke="var(--text-muted)" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      </button>

      {/* Gramática resumida (sempre visível) */}
      {grammarParts.length > 0 && (
        <div style={{ padding: '0 11px 8px', display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {grammarParts.map((p, i) => (
            <span key={i} style={{
              fontSize: 9, fontWeight: 600, padding: '1px 6px', borderRadius: 3,
              background: 'var(--bg-surface)', border: '1px solid var(--border-subtle, #1e1e2d)',
              color: 'var(--text-tertiary, #606078)',
            }}>
              {p}
            </span>
          ))}
        </div>
      )}

      {/* Detalhes expandidos */}
      {expanded && (
        <div style={{ borderTop: '1px solid var(--border)', padding: '10px 11px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {/* Raiz */}
          {word.root && (
            <div>
              <SectionLabel>Raiz</SectionLabel>
              <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontFamily: 'serif' }}>
                {word.root}
              </span>
              {word.root_strong && (
                <span style={{ fontSize: 9, color: 'var(--accent)', marginLeft: 6 }}>
                  ({word.root_strong})
                </span>
              )}
            </div>
          )}

          {/* Significados */}
          {word.meanings.length > 0 && (
            <div>
              <SectionLabel>Significados possíveis</SectionLabel>
              <ol style={{ margin: 0, paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 3 }}>
                {word.meanings.map((m, i) => (
                  <li key={i} style={{ fontSize: 12, color: 'var(--text-primary)', lineHeight: 1.5 }}>
                    {m}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* KJV */}
          {word.kjv_translation && (
            <div>
              <SectionLabel>Traduções KJV</SectionLabel>
              <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                {word.kjv_translation.slice(0, 150)}
              </p>
            </div>
          )}

          {/* Campo semântico */}
          {word.semantic_field && (
            <div>
              <SectionLabel>Campo semântico</SectionLabel>
              <Prose text={word.semantic_field} />
            </div>
          )}

          {/* Uso no corpus */}
          {word.corpus_usage && (
            <div>
              <SectionLabel>Uso no corpus bíblico</SectionLabel>
              <Prose text={word.corpus_usage} />
            </div>
          )}

          {/* Nota */}
          {word.source_note && (
            <div style={{
              padding: '6px 8px', borderRadius: 6,
              background: 'var(--warning-dim, rgba(234,179,8,0.12))',
              border: '1px solid rgba(234,179,8,0.3)',
            }}>
              <p style={{ margin: 0, fontSize: 11, color: 'var(--warning, #eab308)', lineHeight: 1.5 }}>
                {word.source_note}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TabMorfologia({ a }: { a: BiblicalSemanticAnalysis }) {
  const significantWords = a.words.filter(
    (w) => !['artigo', 'conjunção', 'partícula'].includes(w.grammar.class?.toLowerCase() ?? '')
  );
  const otherWords = a.words.filter(
    (w) => ['artigo', 'conjunção', 'partícula'].includes(w.grammar.class?.toLowerCase() ?? '')
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)' }}>
        Clique em cada palavra para expandir a análise morfológica completa.
      </p>

      {/* Palavras principais */}
      {significantWords.map((w, i) => <WordCard key={`${w.strong_number}-${i}`} word={w} />)}

      {/* Palavras funcionais colapsadas */}
      {otherWords.length > 0 && (
        <details style={{ marginTop: 4 }}>
          <summary style={{ fontSize: 11, color: 'var(--text-muted)', cursor: 'pointer', listStyle: 'none', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6 }}>
            <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
              <path d="M2 4l4 4 4-4" stroke="var(--text-muted)" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            {otherWords.length} palavra{otherWords.length > 1 ? 's' : ''} funcional{otherWords.length > 1 ? 'is' : ''} (artigos, conjunções)
          </summary>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
            {otherWords.map((w, i) => <WordCard key={`func-${w.strong_number}-${i}`} word={w} />)}
          </div>
        </details>
      )}
    </div>
  );
}

// ── Aba: Contexto ─────────────────────────────────────────────────────────────

function TabContexto({ a }: { a: BiblicalSemanticAnalysis }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Histórico-cultural */}
      {a.historical_cultural && (
        <div>
          <SectionLabel>Contexto histórico e cultural</SectionLabel>
          <Prose text={a.historical_cultural} />
        </div>
      )}

      {/* Gênero literário */}
      {a.literary.genre && (
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <SectionLabel>Gênero literário</SectionLabel>
            <span style={{
              fontSize: 10, fontWeight: 700, padding: '1px 8px', borderRadius: 4, marginLeft: 'auto',
              background: 'var(--bg-surface)', border: '1px solid var(--border)', color: 'var(--text-secondary)',
            }}>
              {GENRE_LABEL[a.literary.genre] ?? a.literary.genre}
            </span>
          </div>
          {a.literary.genre_impact && <Prose text={a.literary.genre_impact} />}
        </Card>
      )}

      {/* Estrutura retórica */}
      {a.literary.rhetorical_structure && (
        <div>
          <SectionLabel>Estrutura retórica</SectionLabel>
          <Prose text={a.literary.rhetorical_structure} />
        </div>
      )}

      {/* Links intertextuais */}
      {a.literary.intertextual_links.length > 0 && (
        <div>
          <SectionLabel>Referências intertextuais</SectionLabel>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {a.literary.intertextual_links.map((ref, i) => (
              <span key={i} style={{
                fontSize: 11, padding: '2px 8px', borderRadius: 4,
                background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                color: 'var(--text-secondary)',
              }}>
                {ref}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Aba: Tensões Interpretativas ──────────────────────────────────────────────

function TabTensoes({ a }: { a: BiblicalSemanticAnalysis }) {
  if (!a.interpretive_tensions.length) {
    return <p style={{ fontSize: 12, color: 'var(--text-muted)', fontStyle: 'italic' }}>Nenhuma tensão interpretativa registrada para esta passagem.</p>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.5 }}>
        Pontos onde tradições teológicas interpretam o texto de formas distintas. O texto original pode ser genuinamente ambíguo.
      </p>

      {a.interpretive_tensions.map((t, i) => (
        <Card key={i}>
          {/* Issue */}
          <p style={{ margin: '0 0 10px', fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.4 }}>
            {t.issue}
          </p>

          {/* Duas tradições */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 10 }}>
            {[
              { label: 'Tradição A', text: t.tradition_a, color: '#378ADD' },
              { label: 'Tradição B', text: t.tradition_b, color: '#D4537E' },
            ].map(({ label, text, color }) => text && (
              <div key={label} style={{
                padding: '7px 10px', borderRadius: 6,
                background: `${color}10`, borderLeft: `3px solid ${color}`,
              }}>
                <span style={{ fontSize: 9, fontWeight: 700, color, textTransform: 'uppercase', letterSpacing: 0.8, display: 'block', marginBottom: 3 }}>
                  {label}
                </span>
                <p style={{ margin: 0, fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{text}</p>
              </div>
            ))}
          </div>

          {/* O que o original diz */}
          {t.text_evidence && (
            <div>
              <SectionLabel>O texto original indica</SectionLabel>
              <Prose text={t.text_evidence} />
            </div>
          )}

          {/* Ambiguidade */}
          {t.ambiguity && (
            <div style={{
              marginTop: 8, padding: '6px 8px', borderRadius: 6,
              background: 'var(--warning-dim, rgba(234,179,8,0.1))',
              border: '1px solid rgba(234,179,8,0.25)',
            }}>
              <p style={{ margin: 0, fontSize: 11, color: 'var(--warning, #eab308)', lineHeight: 1.5 }}>
                <strong>Ambiguidade:</strong> {t.ambiguity}
              </p>
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}

// ── Aba: Síntese ──────────────────────────────────────────────────────────────

function TabSintese({ a }: { a: BiblicalSemanticAnalysis }) {
  const s = a.synthesis;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {s.probable_meaning && (
        <Card>
          <SectionLabel>Sentido mais provável no contexto original</SectionLabel>
          <Prose text={s.probable_meaning} />
        </Card>
      )}

      {s.lost_in_translation && (
        <div>
          <SectionLabel>O que se perde em tradução</SectionLabel>
          <Prose text={s.lost_in_translation} />
        </div>
      )}

      {s.theological_weight && (
        <div>
          <SectionLabel>Peso teológico no cânon</SectionLabel>
          <Prose text={s.theological_weight} />
        </div>
      )}

      {s.related_texts.length > 0 && (
        <div>
          <SectionLabel>Textos relacionados (mesmo conceito)</SectionLabel>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {s.related_texts.map((ref, i) => (
              <span key={i} style={{
                fontSize: 11, padding: '2px 8px', borderRadius: 4,
                background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                color: 'var(--text-secondary)',
              }}>
                {ref}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Metadados */}
      <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
          Strong: {a.sources.strongs} palavras
        </span>
        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
          IA: {a.sources.llm} palavras
        </span>
        <span style={{ fontSize: 10, color: 'var(--text-muted)', marginLeft: 'auto' }}>
          {new Date(a.generated_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  );
}

// ── Componente principal ──────────────────────────────────────────────────────

interface SemanticAnalysisPanelProps {
  /** Referência canônica (ex: "João 1:1", "Gênesis 1:1-3") */
  reference: string;
  /** Texto da passagem — pode ser em PT (será reconstruído) ou no original */
  passage?: string;
}

export function SemanticAnalysisPanel({ reference, passage }: SemanticAnalysisPanelProps) {
  const [analysis, setAnalysis] = useState<BiblicalSemanticAnalysis | null>(null);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState<string | null>(null);
  const [tab,      setTab]      = useState<Tab>('texto');

  // Reset quando a referência muda
  useEffect(() => {
    setAnalysis(null);
    setError(null);
    setLoading(false);
    setTab('texto');
  }, [reference]);

  const run = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.biblical.analyze(
        passage ?? reference,
        reference
      );
      setAnalysis(result);
    } catch (err: unknown) {
      setError((err as Error).message ?? 'Erro ao analisar passagem');
    } finally {
      setLoading(false);
    }
  }, [reference, passage]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{
          fontSize: 9, fontWeight: 700, letterSpacing: 1.2,
          textTransform: 'uppercase', color: 'var(--text-muted)', flex: 1,
        }}>
          Análise Semântica
        </span>

        {analysis && (
          <button
            onClick={run}
            disabled={loading}
            title="Regenerar análise"
            style={{
              background: 'none', border: '1px solid var(--border)', borderRadius: 5,
              color: 'var(--text-muted)', cursor: loading ? 'default' : 'pointer',
              padding: '2px 7px', fontSize: 10, transition: 'all 0.15s',
            }}
          >
            {loading ? '...' : 'Regenerar'}
          </button>
        )}
      </div>

      {/* Trigger button */}
      {!analysis && (
        <button
          onClick={run}
          disabled={loading}
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            padding: '10px 16px',
            background: loading ? 'var(--bg-elevated)' : 'var(--accent-subtle)',
            border: `1px solid ${loading ? 'var(--border)' : 'var(--accent-dim)'}`,
            borderRadius: 8, cursor: loading ? 'default' : 'pointer',
            color: loading ? 'var(--text-muted)' : 'var(--accent)',
            fontSize: 12, fontWeight: 600, transition: 'all 0.15s',
          }}
        >
          {loading ? (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{ animation: 'spin 0.8s linear infinite' }}>
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
              </svg>
              Analisando no idioma original...
            </>
          ) : (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              Analisar no idioma original
            </>
          )}
        </button>
      )}

      {/* Erro */}
      {error && (
        <div style={{
          padding: '8px 10px', borderRadius: 7,
          background: 'var(--error-dim)', border: '1px solid rgba(239,68,68,0.35)',
          fontSize: 11, color: 'var(--error, #ef4444)',
        }}>
          {error}
        </div>
      )}

      {/* Resultado com abas */}
      {analysis && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          {/* Tab bar */}
          <div style={{
            display: 'flex', gap: 0,
            borderBottom: '1px solid var(--border)',
            overflowX: 'auto', flexShrink: 0,
          }}>
            {TABS.map(({ id, label }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                style={{
                  padding: '7px 10px', fontSize: 11, fontWeight: tab === id ? 700 : 400,
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: tab === id ? 'var(--accent)' : 'var(--text-muted)',
                  borderBottom: tab === id ? '2px solid var(--accent)' : '2px solid transparent',
                  marginBottom: -1, whiteSpace: 'nowrap', transition: 'all 0.12s',
                  flexShrink: 0,
                }}
              >
                {label}
                {id === 'tensoes' && analysis.interpretive_tensions.length > 0 && (
                  <span style={{
                    marginLeft: 4, fontSize: 9, fontWeight: 700,
                    background: 'var(--warning-dim, rgba(234,179,8,0.15))',
                    color: 'var(--warning, #eab308)',
                    border: '1px solid rgba(234,179,8,0.3)',
                    borderRadius: 3, padding: '0 4px',
                  }}>
                    {analysis.interpretive_tensions.length}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Conteúdo da aba */}
          <div style={{ paddingTop: 14 }}>
            {tab === 'texto'      && <TabTexto      a={analysis} />}
            {tab === 'morfologia' && <TabMorfologia  a={analysis} />}
            {tab === 'contexto'   && <TabContexto    a={analysis} />}
            {tab === 'tensoes'    && <TabTensoes      a={analysis} />}
            {tab === 'sintese'    && <TabSintese      a={analysis} />}
          </div>
        </div>
      )}
    </div>
  );
}
