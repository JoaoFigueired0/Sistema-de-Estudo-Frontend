/**
 * Memória operacional da IA Bíblica.
 *
 * REGRA FUNDAMENTAL: Este JSON armazena APENAS contexto operacional,
 * perfil do usuário, preferências e estado da conversa.
 *
 * NUNCA armazenar aqui:
 *  - Versículos, textos bíblicos, traduções
 *  - Palavras hebraicas/gregas/aramaicas
 *  - Strong Numbers, léxicos, morfologia
 *  - Personagens, eventos, conceitos bíblicos
 *  - Referências cruzadas
 *
 * Todo conhecimento bíblico vem exclusivamente do grafo de conhecimento.
 */

export const MEMORY_KEY = 'biblical_ai_memory'
export const MEMORY_VERSION = 2

export const DEFAULT_MEMORY = {
  /**
   * Versão do schema. Permite migrações futuras sem perda de dados.
   */
  schema_version: MEMORY_VERSION,

  /**
   * Perfil acadêmico e teológico do usuário.
   * Determina o nível de profundidade das respostas e o vocabulário usado.
   */
  perfil_usuario: {
    nome: '',
    /**
     * Nível geral de conhecimento bíblico:
     * - iniciante: conhece a Bíblia em tradução, sem idiomas originais
     * - intermediário: estuda teologia, familiarizado com conceitos exegéticos
     * - avançado: estuda comentários, algum contato com original
     * - acadêmico: lê hebraico/grego, usa fontes primárias
     */
    nivel_biblico: 'iniciante' as 'iniciante' | 'intermediário' | 'avançado' | 'acadêmico',
    /**
     * Nível de hebraico bíblico:
     * - nenhum: resposta usa apenas transliteração
     * - básico: mostra script hebraico com transliteração detalhada
     * - intermediário: inclui análise morfológica básica
     * - avançado: inclui análise sintática e discussão de variantes textuais
     */
    nivel_hebraico: 'nenhum' as 'nenhum' | 'básico' | 'intermediário' | 'avançado',
    nivel_grego: 'nenhum' as 'nenhum' | 'básico' | 'intermediário' | 'avançado',
    nivel_aramaico: 'nenhum' as 'nenhum' | 'básico' | 'intermediário' | 'avançado',
    /**
     * Tradição hermenêutica do usuário.
     * Informa qual abordagem interpretativa priorizar quando há múltiplas interpretações.
     * Exemplos: "histórico-gramatical", "canônica", "reformada", "católica", "pentecostal"
     */
    tradicao_teologica: '',
    idioma_respostas: 'pt-BR',
  },

  /**
   * Preferências de exibição e análise.
   * Controla O QUE a IA inclui nas respostas, não o QUE ela sabe.
   */
  preferencias: {
    /**
     * Profundidade lexical:
     * - básica: Strong Number + tradução principal
     * - completa: Strong + transliteração + raiz + principais usos
     * - técnica: tudo acima + morfologia + variantes textuais + comparação com LXX/MT
     */
    profundidade_lexical: 'completa' as 'básica' | 'completa' | 'técnica',
    mostrar_transliteracao: true,
    mostrar_script_original: true,
    mostrar_strong_numbers: true,
    mostrar_morfologia: false,
    mostrar_etimologia: true,
    mostrar_referencias_cruzadas: true,
    mostrar_evolucao_conceito: true,
    mostrar_contexto_historico: true,
    /**
     * Versão bíblica usada para citar versículos em português.
     * O texto em original sempre vem do grafo (hebraico/grego).
     */
    versao_biblica_referencia: 'ARA' as 'ARA' | 'NVI' | 'ACF' | 'KJV' | 'NRSV',
    /**
     * Quando há ambiguidade de tradução, quais tradições comparar.
     */
    comparar_tradicoes: false,
  },

  /**
   * Estado da sessão de estudo atual.
   * Rastreia O QUE está sendo estudado nesta conversa, não O QUE a Bíblia diz.
   */
  contexto_atual: {
    /**
     * Referência canônica em estudo. Ex: "João 3:16", "Gênesis 1:1", "Romanos 8"
     * Nunca armazena o texto do versículo — apenas a referência.
     */
    passagem_em_estudo: '',
    livro: '',
    testamento: '' as '' | 'AT' | 'NT',
    /**
     * Tema teológico central da sessão. Ex: "redenção", "aliança", "ressurreição"
     * Não é uma definição — é apenas um rótulo para orientar a IA.
     */
    tema_teologico: '',
    /**
     * Modo de estudo determina a estrutura da resposta:
     * - exegese: análise versículo por versículo, palavra por palavra
     * - teologia-biblica: rastreia conceito através do cânon completo
     * - devocional: aplica o texto à vida prática, menos técnico
     * - comparativo: compara passagens paralelas, diferentes perspectivas
     */
    modo_estudo: 'exegese' as 'exegese' | 'teologia-biblica' | 'devocional' | 'comparativo',
  },

  /**
   * Instruções operacionais para o comportamento da IA.
   * Define tom, profundidade e restrições de resposta.
   */
  instrucoes_para_ia: {
    tom: 'didático' as 'formal' | 'didático' | 'técnico' | 'pastoral',
    /**
     * Nível de detalhamento das respostas:
     * - introdutório: explica sem pressupor conhecimento prévio
     * - moderado: pressupõe familiaridade com termos bíblicos básicos
     * - aprofundado: usa terminologia técnica, cita comentários
     * - especialista: máximo de profundidade, discussão acadêmica
     */
    nivel_detalhamento: 'moderado' as 'introdutório' | 'moderado' | 'aprofundado' | 'especialista',
    /**
     * Tópicos a evitar nas respostas. Ex: ["polêmica denominacional", "política"]
     */
    evitar: [] as string[],
    /**
     * Aspectos a enfatizar. Ex: ["aplicação prática", "contexto histórico", "referências cruzadas"]
     */
    enfatizar: [] as string[],
    /**
     * Quando true, a IA sempre informa quando existem múltiplas interpretações válidas
     * em vez de apresentar apenas uma como definitiva.
     */
    sempre_indicar_ambiguidade: true,
    /**
     * Quando true, prioriza o texto hebraico (AT) ou grego (NT) sobre qualquer tradução.
     */
    priorizar_idiomas_originais: true,
  },

  /**
   * Rastreamento do estado interno da conversa.
   * Permite continuidade entre mensagens sem re-consultar o grafo.
   * NUNCA armazena dados bíblicos — apenas referências e rótulos.
   */
  estado_da_conversa: {
    /**
     * Última referência canônica consultada. Ex: "João 1:1"
     * Apenas a referência, nunca o texto.
     */
    ultimo_versiculo_consultado: '',
    /**
     * Strong Numbers consultados nesta sessão. Ex: ["H430", "G3056"]
     * Apenas os números — os dados lexicais vêm do grafo.
     */
    strong_numbers_consultados: [] as string[],
    /**
     * Transliterações das palavras consultadas nesta sessão.
     * Ex: ["Elohim", "Logos", "Chesed"]
     */
    palavras_consultadas_sessao: [] as string[],
    /**
     * Temas teológicos abordados nesta sessão.
     * Ex: ["criação", "aliança", "nova criação"]
     */
    temas_abordados_sessao: [] as string[],
  },

  /**
   * Resumo das últimas sessões de estudo.
   * Máximo 10 entradas. Cada entrada é uma frase curta descrevendo o que foi estudado.
   * Ex: "Estudou o conceito de hesed em Oséias 6:6 e suas implicações para a aliança"
   * NUNCA inclui dados bíblicos literais — apenas descrições do que foi feito.
   */
  historico_resumido: [] as string[],
}

export type MemoryData = typeof DEFAULT_MEMORY

// ── Carregamento e salvamento ────────────────────────────────────────────────

export function loadMemory(): MemoryData | null {
  try {
    const raw = localStorage.getItem(MEMORY_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as MemoryData

    // Migração: se a versão for antiga ou não existir, retorna null para forçar reset
    if (!parsed.schema_version || parsed.schema_version < MEMORY_VERSION) {
      console.info('[Memory] Schema desatualizado, redefinindo para padrão v2')
      return null
    }

    return parsed
  } catch {
    return null
  }
}

export function saveMemory(data: MemoryData): void {
  localStorage.setItem(MEMORY_KEY, JSON.stringify({ ...data, schema_version: MEMORY_VERSION }))
}

// ── Construção do contexto para injeção no prompt ────────────────────────────

/**
 * Constrói o bloco de contexto operacional para injetar no prompt da IA.
 *
 * IMPORTANTE: Este contexto informa a IA COMO responder, não O QUE responder.
 * O conteúdo bíblico sempre vem do grafo de conhecimento.
 */
export function buildMemoryContext(mem: MemoryData): string {
  const lines: string[] = [
    '=== CONTEXTO OPERACIONAL DO USUÁRIO ===',
  ]

  const p = mem.perfil_usuario
  if (p.nome)               lines.push(`Usuário: ${p.nome}`)
  if (p.nivel_biblico)      lines.push(`Nível bíblico: ${p.nivel_biblico}`)
  if (p.nivel_hebraico !== 'nenhum') lines.push(`Hebraico: ${p.nivel_hebraico}`)
  if (p.nivel_grego !== 'nenhum')    lines.push(`Grego: ${p.nivel_grego}`)
  if (p.nivel_aramaico !== 'nenhum') lines.push(`Aramaico: ${p.nivel_aramaico}`)
  if (p.tradicao_teologica) lines.push(`Tradição teológica: ${p.tradicao_teologica}`)

  lines.push('')
  lines.push('=== PREFERÊNCIAS DE RESPOSTA ===')

  const pr = mem.preferencias
  lines.push(`Profundidade lexical: ${pr.profundidade_lexical}`)
  lines.push(`Versão bíblica de referência (PT): ${pr.versao_biblica_referencia}`)
  if (pr.mostrar_transliteracao)       lines.push('- Incluir transliteração')
  if (pr.mostrar_script_original)      lines.push('- Incluir script original (hebraico/grego)')
  if (pr.mostrar_strong_numbers)       lines.push('- Incluir Strong Numbers')
  if (pr.mostrar_morfologia)           lines.push('- Incluir análise morfológica')
  if (pr.mostrar_etimologia)           lines.push('- Incluir etimologia')
  if (pr.mostrar_referencias_cruzadas) lines.push('- Incluir referências cruzadas')
  if (pr.mostrar_evolucao_conceito)    lines.push('- Incluir evolução do conceito no cânon')
  if (pr.mostrar_contexto_historico)   lines.push('- Incluir contexto histórico')

  lines.push('')
  lines.push('=== SESSÃO ATUAL ===')

  const c = mem.contexto_atual
  if (c.passagem_em_estudo) lines.push(`Passagem em estudo: ${c.passagem_em_estudo}`)
  if (c.livro)              lines.push(`Livro: ${c.livro}`)
  if (c.testamento)         lines.push(`Testamento: ${c.testamento}`)
  if (c.tema_teologico)     lines.push(`Tema teológico: ${c.tema_teologico}`)
  if (c.modo_estudo)        lines.push(`Modo de estudo: ${c.modo_estudo}`)

  const i = mem.instrucoes_para_ia
  if (i.tom)                lines.push(`Tom: ${i.tom}`)
  if (i.nivel_detalhamento) lines.push(`Detalhamento: ${i.nivel_detalhamento}`)
  if (i.evitar?.length)     lines.push(`Evitar: ${i.evitar.join(', ')}`)
  if (i.enfatizar?.length)  lines.push(`Enfatizar: ${i.enfatizar.join(', ')}`)
  if (i.sempre_indicar_ambiguidade)    lines.push('- Sempre indicar quando há múltiplas interpretações')
  if (i.priorizar_idiomas_originais)   lines.push('- Priorizar idiomas originais sobre traduções')

  const e = mem.estado_da_conversa
  if (e.ultimo_versiculo_consultado)   lines.push(`Último versículo: ${e.ultimo_versiculo_consultado}`)
  if (e.palavras_consultadas_sessao?.length)
    lines.push(`Palavras consultadas: ${e.palavras_consultadas_sessao.join(', ')}`)
  if (e.temas_abordados_sessao?.length)
    lines.push(`Temas da sessão: ${e.temas_abordados_sessao.join(', ')}`)

  if (mem.historico_resumido?.length) {
    lines.push('')
    lines.push('=== HISTÓRICO (últimas sessões) ===')
    mem.historico_resumido.slice(-5).forEach((h) => lines.push(`- ${h}`))
  }

  lines.push('')
  lines.push('INSTRUÇÃO: Use este contexto para calibrar o nível e o tom da resposta.')
  lines.push('O conteúdo bíblico (textos, lexemas, Strong Numbers) vem do grafo de conhecimento, não deste contexto.')

  return lines.join('\n')
}
