import React, { useEffect, useMemo, useState } from 'react';
import { GraduationCap, FolderOpen, ExternalLink, Plus, Trash2, Loader2, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { supabase, isSupabaseConfigured } from '../services/supabaseClient';
import { UserRole } from '../types';
import { useTurmaAtiva } from '../contexts/TurmaAtivaContext';
import { identidadeDoSegmento } from '../services/identidade';
import { MaterialEscola, SEGMENTOS_ESCOLA, GRUPOS_SEGMENTOS, linkDriveValido, MATERIAIS_ESCOLA_EXEMPLO } from '../services/escola';

const OUTRO = '__outro__';
const vazio = { titulo: '', descricao: '', segmento: SEGMENTOS_ESCOLA[0], outro: '', turma_id: '', url: '' };

const EscolaFormacaoView: React.FC = () => {
  const { user } = useAuth();
  const { turmas } = useData();
  const useDb = isSupabaseConfigured();

  const [materiais, setMateriais] = useState<MaterialEscola[]>(useDb ? [] : MATERIAIS_ESCOLA_EXEMPLO);
  const [estado, setEstado] = useState<'carregando' | 'pronto' | 'erro'>(useDb ? 'carregando' : 'pronto');
  const [filtro, setFiltro] = useState('Todos');
  const { segmento } = useTurmaAtiva();
  const [form, setForm] = useState(vazio);
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const isAdmin = user?.role === UserRole.ADMIN;
  const isCoord = user?.role === UserRole.COORDENADOR;
  const podeCadastrar = isAdmin || (isCoord && !!user?.comunidade_id);
  const podeApagar = (m: MaterialEscola) => isAdmin || (isCoord && !!m.comunidade_id && m.comunidade_id === user?.comunidade_id);

  useEffect(() => {
    if (!useDb || !supabase) return;
    let ativo = true;
    supabase
      .from('materiais')
      .select('id, titulo, descricao, segmento, turma_id, comunidade_id, url, created_at')
      .eq('area', 'escola')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!ativo) return;
        if (error) { setEstado('erro'); return; }
        setMateriais((data || []) as MaterialEscola[]);
        setEstado('pronto');
      });
    return () => { ativo = false; };
  }, [useDb]);

  const nomeTurma = (id: string | null) => {
    if (!id) return '';
    const t = turmas.find(x => x.id === id);
    return t ? `${t.etapa_nome}${t.dia_encontro ? ` · ${t.dia_encontro}` : ''}` : 'Turma';
  };

  const segmentos = useMemo(() => {
    const extras = Array.from(new Set<string>(materiais.map(m => m.segmento))).filter(s => !SEGMENTOS_ESCOLA.includes(s)).sort();
    return [...SEGMENTOS_ESCOLA, ...extras];
  }, [materiais]);

  const visiveis = filtro === 'Todos' ? materiais : materiais.filter(m => m.segmento === filtro);
  const porSegmento = segmentos
    .map(seg => ({ seg, itens: visiveis.filter(m => m.segmento === seg) }))
    .filter(g => g.itens.length > 0);
  // Só mostra como filtro os segmentos que já têm material, para não encher a tela de botões vazios.
  const segmentosComMaterial = segmentos.filter(seg => materiais.some(m => m.segmento === seg));

  // Abre já no segmento de quem entrou (ex.: catequista da Perseverança vê Perseverança), se houver material dele.
  const [filtroInicialFeito, setFiltroInicialFeito] = useState(false);
  useEffect(() => {
    if (filtroInicialFeito || !materiais.length) return;
    if (segmentosComMaterial.includes(segmento.nome)) setFiltro(segmento.nome);
    setFiltroInicialFeito(true);
  }, [filtroInicialFeito, materiais.length, segmentosComMaterial, segmento.nome]);

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro('');
    const segmento = form.segmento === OUTRO ? form.outro.trim() : form.segmento;
    if (!form.titulo.trim()) return setErro('Informe o título.');
    if (!segmento) return setErro('Informe o segmento.');
    if (!linkDriveValido(form.url)) return setErro('Use um link do Google Drive (drive.google.com ou docs.google.com).');

    const novo = {
      titulo: form.titulo.trim(),
      descricao: form.descricao.trim(),
      segmento,
      turma_id: form.turma_id || null,
      // Admin cadastra para a paróquia inteira; coordenador, para a própria comunidade.
      comunidade_id: isAdmin ? null : user?.comunidade_id || null,
      url: form.url.trim(),
    };

    if (!useDb || !supabase) {
      setMateriais(prev => [{ ...novo, id: String(Date.now()), created_at: new Date().toISOString() }, ...prev]);
      setForm(vazio); setAberto(false);
      return;
    }
    if (!user?.parish_id) return setErro('Seu cadastro está sem paróquia. Fale com a administração.');
    setSalvando(true);
    const { data, error } = await supabase
      .from('materiais')
      .insert({ ...novo, paroquia_id: user.parish_id, area: 'escola', tipo: 'LINK', categoria: 'Formação' })
      .select('id, titulo, descricao, segmento, turma_id, comunidade_id, url, created_at')
      .single();
    setSalvando(false);
    if (error || !data) return setErro('Não foi possível salvar. Confira se você coordena esta comunidade.');
    setMateriais(prev => [data as MaterialEscola, ...prev]);
    setForm(vazio); setAberto(false);
  };

  const apagar = async (m: MaterialEscola) => {
    if (useDb && supabase) {
      const { error } = await supabase.from('materiais').delete().eq('id', m.id);
      if (error) return;
    }
    setMateriais(prev => prev.filter(x => x.id !== m.id));
  };

  const campo = 'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-church-500 outline-none';

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-gray-900 flex items-center gap-2">
            <GraduationCap size={28} className="text-church-600" />
            Escola Pastoral de Formação
          </h2>
          <p className="text-gray-500 text-sm mt-1">Materiais de formação por segmento e por turma, guardados no Google Drive.</p>
        </div>
        {podeCadastrar && (
          <button onClick={() => { setAberto(true); setErro(''); }}
            className="bg-church-600 text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2 hover:bg-church-700 shadow-sm">
            <Plus size={18} /> Adicionar material
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {['Todos', ...segmentosComMaterial].map(s => (
          <button key={s} onClick={() => setFiltro(s)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${filtro === s ? 'bg-church-600 text-white border-church-600' : 'bg-white text-gray-600 border-gray-200 hover:border-church-300'}`}>
            {s !== 'Todos' && <span className={`inline-block w-2 h-2 rounded-full mr-1.5 align-middle ${identidadeDoSegmento(s).cor.ponto}`} />}
            {s}
          </button>
        ))}
      </div>

      {estado === 'carregando' && <div className="flex justify-center py-10 text-church-600"><Loader2 className="animate-spin" size={28} /></div>}
      {estado === 'erro' && <div className="rounded-2xl p-5 bg-red-50 border border-red-100 text-sm text-red-700">Não foi possível carregar os materiais agora.</div>}
      {estado === 'pronto' && porSegmento.length === 0 && (
        <div className="rounded-2xl p-8 bg-white border border-gray-100 text-center text-sm text-gray-500">
          Nenhum material cadastrado{filtro !== 'Todos' ? ` em ${filtro}` : ''} ainda.
          {podeCadastrar && ' Use "Adicionar material" para colar o link da pasta ou do arquivo no Drive.'}
        </div>
      )}

      {porSegmento.map(({ seg, itens }) => (
        <section key={seg} className="space-y-3">
          <h3 className="text-sm font-bold text-gray-700">{seg}</h3>
          {itens.map(m => (
            <div key={m.id} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="p-2.5 rounded-xl bg-church-50 text-church-600 shrink-0"><FolderOpen size={20} /></div>
                <div className="min-w-0">
                  <h4 className="font-bold text-gray-900">{m.titulo}</h4>
                  {m.descricao && <p className="text-sm text-gray-500">{m.descricao}</p>}
                  <div className="flex flex-wrap gap-2 mt-1.5 text-[11px] font-semibold">
                    <span className={`px-2 py-0.5 rounded-full ${m.comunidade_id ? 'bg-gray-100 text-gray-600' : 'bg-church-100 text-church-700'}`}>
                      {m.comunidade_id ? 'Comunidade' : 'Paróquia'}
                    </span>
                    {m.turma_id && <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">{nomeTurma(m.turma_id)}</span>}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a href={m.url} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-church-700 bg-church-50 border border-church-100 hover:bg-church-100 px-3 py-1.5 rounded-lg">
                  Abrir no Drive <ExternalLink size={14} />
                </a>
                {podeApagar(m) && (
                  <button onClick={() => apagar(m)} title="Remover material" className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50">
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </section>
      ))}

      {aberto && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setAberto(false)}>
          <form onSubmit={salvar} onClick={e => e.stopPropagation()} className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-900">Adicionar material</h3>
              <button type="button" onClick={() => setAberto(false)} className="p-1 text-gray-400 hover:text-gray-700"><X size={18} /></button>
            </div>
            <p className="text-xs text-gray-500">
              {isAdmin ? 'Vai para todas as comunidades da paróquia.' : `Vai para a sua comunidade${user?.comunidade ? ` (${user.comunidade})` : ''}.`}
              {' '}No Drive, deixe o arquivo ou a pasta como "qualquer pessoa com o link pode ver" só se o material puder ser público.
            </p>
            <input className={campo} placeholder="Título (ex.: Slides dos encontros: Crisma)" value={form.titulo} onChange={e => setForm({ ...form, titulo: e.target.value })} />
            <select className={campo} value={form.segmento} onChange={e => setForm({ ...form, segmento: e.target.value })}>
              {GRUPOS_SEGMENTOS.map(g => (
                <optgroup key={g.area} label={g.area}>
                  {g.segmentos.map(s => <option key={s} value={s}>{s}</option>)}
                </optgroup>
              ))}
              <option value={OUTRO}>Outro segmento…</option>
            </select>
            {form.segmento === OUTRO && (
              <input className={campo} placeholder="Nome do segmento (ex.: Liturgia)" value={form.outro} onChange={e => setForm({ ...form, outro: e.target.value })} />
            )}
            {!isAdmin && turmas.length > 0 && (
              <select className={campo} value={form.turma_id} onChange={e => setForm({ ...form, turma_id: e.target.value })}>
                <option value="">Todas as turmas do segmento</option>
                {turmas.map(t => <option key={t.id} value={t.id}>{t.etapa_nome}{t.dia_encontro ? ` · ${t.dia_encontro}` : ''}</option>)}
              </select>
            )}
            <input className={campo} placeholder="Link do Google Drive" value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} />
            <textarea className={campo} rows={2} placeholder="Descrição (opcional)" value={form.descricao} onChange={e => setForm({ ...form, descricao: e.target.value })} />
            {erro && <p className="text-sm text-red-600">{erro}</p>}
            <button type="submit" disabled={salvando}
              className="w-full bg-church-600 text-white py-2.5 rounded-xl font-bold hover:bg-church-700 disabled:opacity-60">
              {salvando ? 'Salvando…' : 'Salvar'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default EscolaFormacaoView;
