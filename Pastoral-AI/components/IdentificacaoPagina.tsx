import React, { useEffect, useMemo } from 'react';
import { ChevronRight, Repeat } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTurmaAtiva } from '../contexts/TurmaAtivaContext';
import { UserRole } from '../types';

interface Props {
  /** Nome da aba aberta (ex.: "Encontros & Frequência"). */
  pagina: string;
  /** A aba trabalha com uma turma só (chamada, histórico, início)? Então mostra a turma e deixa trocar. */
  comTurma: boolean;
}

/**
 * Faixa no topo de cada aba que diz onde a pessoa está:
 * Paróquia › Comunidade › Segmento › Turma, com a cor e o ícone do segmento.
 * Vale para qualquer segmento, inclusive os que forem cadastrados depois.
 */
const IdentificacaoPagina: React.FC<Props> = ({ pagina, comTurma }) => {
  const { user } = useAuth();
  const { segmento, turma, turmasVisiveis, setTurmaId, segmentoDaTurma, nomeTurma } = useTurmaAtiva();
  const { cor, Icone } = segmento;
  const papel = user?.role === UserRole.LIDER ? 'Líder' : user?.role === UserRole.COORDENADOR ? 'Coordenação' : user?.role || '';

  // Título da aba do navegador também identifica a página.
  useEffect(() => {
    const partes = [pagina, segmento.nome, comTurma && turma ? nomeTurma(turma) : '', 'Vínculo'].filter(Boolean);
    document.title = partes.join(' · ');
  }, [pagina, segmento.nome, comTurma, turma, nomeTurma]);

  // Turmas agrupadas por segmento, para quem atende mais de um não confundir na troca.
  const grupos = useMemo(() => {
    const mapa = new Map<string, typeof turmasVisiveis>();
    turmasVisiveis.forEach(t => {
      const seg = segmentoDaTurma(t).nome;
      mapa.set(seg, [...(mapa.get(seg) || []), t]);
    });
    return Array.from(mapa.entries());
  }, [turmasVisiveis, segmentoDaTurma]);

  const caminho = [user?.paroquia, user?.comunidade, segmento.nome, comTurma && turma ? nomeTurma(turma) : ''].filter(Boolean) as string[];

  return (
    <section
      aria-label="Onde você está"
      data-segmento={segmento.nome}
      className={`rounded-2xl border ${cor.borda} ${cor.faixa} p-4 md:p-5 mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-3 print:hidden`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className={`w-11 h-11 rounded-xl ${cor.icone} flex items-center justify-center shrink-0 shadow-sm`}>
          <Icone size={22} />
        </div>
        <div className="min-w-0">
          <nav aria-label="Caminho" className="flex items-center flex-wrap gap-x-1 text-[11px] text-gray-500">
            {caminho.map((parte, i) => (
              <React.Fragment key={i}>
                {i > 0 && <ChevronRight size={11} className="text-gray-400" />}
                <span className={i === caminho.length - 1 ? 'font-semibold text-gray-700' : ''}>{parte}</span>
              </React.Fragment>
            ))}
          </nav>
          <h1 className={`font-serif text-xl md:text-2xl font-semibold leading-tight ${cor.texto}`}>
            {segmento.nome}
            {comTurma && turma && <span className="font-sans text-base md:text-lg font-medium text-gray-600"> · {nomeTurma(turma)}</span>}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">{pagina}{papel ? ` · ${papel}` : ''}</p>
        </div>
      </div>

      {comTurma && turmasVisiveis.length > 1 && (
        <label className="flex items-center gap-2 bg-white/80 border border-gray-200 rounded-xl px-3 py-2 text-sm shrink-0">
          <Repeat size={15} className="text-gray-400" />
          <span className="sr-only">Trocar turma</span>
          <select
            value={turma?.id || ''}
            onChange={e => setTurmaId(e.target.value)}
            className="bg-transparent outline-none font-medium text-gray-800 max-w-[16rem]"
          >
            {grupos.map(([seg, lista]) => (
              <optgroup key={seg} label={seg}>
                {lista.map(t => <option key={t.id} value={t.id}>{nomeTurma(t)}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
      )}
    </section>
  );
};

export default IdentificacaoPagina;
