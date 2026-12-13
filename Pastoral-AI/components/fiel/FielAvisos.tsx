import React, { useEffect, useState } from 'react';
import { Bell, AlertCircle, Info, Loader2 } from 'lucide-react';
import { useFiel } from '../../contexts/FielContext';

interface AvisoPublico {
  id: string;
  titulo: string;
  conteudo: string;
  prioridade: string | null;
  created_at: string;
  comunidade_id: string | null;
}

const formatarData = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR');
};

const FielAvisos: React.FC = () => {
  const { session } = useFiel();
  const [avisos, setAvisos] = useState<AvisoPublico[]>([]);
  const [estado, setEstado] = useState<'carregando' | 'pronto' | 'erro'>('carregando');

  useEffect(() => {
    if (!session?.comunidadeId) return;
    let ativo = true;
    setEstado('carregando');
    fetch(`/api/public/avisos?comunidade=${encodeURIComponent(session.comunidadeId)}`)
      .then(async res => {
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json();
        if (ativo) {
          setAvisos(Array.isArray(data.avisos) ? data.avisos : []);
          setEstado('pronto');
        }
      })
      .catch(() => ativo && setEstado('erro'));
    return () => {
      ativo = false;
    };
  }, [session?.comunidadeId]);

  const urgente = (p: string | null) => (p || '').toLowerCase() === 'alta' || (p || '').toLowerCase() === 'urgente';

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 rounded-xl bg-church-100">
          <Bell size={28} className="text-church-600" />
        </div>
        <div>
          <h2 className="font-serif text-xl font-semibold text-gray-900">Avisos</h2>
          <p className="text-sm text-gray-500">Comunicados da paróquia e da {session?.comunidadeNome || 'sua comunidade'}</p>
        </div>
      </div>

      {estado === 'carregando' && (
        <div className="flex justify-center py-10 text-church-600">
          <Loader2 className="animate-spin" size={28} />
        </div>
      )}

      {estado === 'erro' && (
        <div className="rounded-2xl p-5 bg-red-50 border border-red-100 text-sm text-red-700">
          Não foi possível carregar os avisos agora. Tente de novo em alguns minutos.
        </div>
      )}

      {estado === 'pronto' && avisos.length === 0 && (
        <div className="rounded-2xl p-6 bg-white border border-gray-100 text-center text-sm text-gray-500">
          Nenhum aviso publicado no momento.
        </div>
      )}

      {estado === 'pronto' && avisos.length > 0 && (
        <div className="space-y-4">
          {avisos.map(av => (
            <div
              key={av.id}
              className={`rounded-2xl p-5 border shadow-sm ${
                urgente(av.prioridade) ? 'bg-amber-50 border-amber-100' : 'bg-white border-gray-100'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className={`p-2 rounded-lg ${urgente(av.prioridade) ? 'bg-amber-100' : 'bg-gray-50'}`}>
                  {urgente(av.prioridade) ? (
                    <AlertCircle size={24} className="text-amber-600" />
                  ) : (
                    <Info size={24} className="text-church-600" />
                  )}
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-gray-900 mb-1">{av.titulo}</h3>
                  <p className="text-sm text-gray-600 mb-2 whitespace-pre-line">{av.conteudo}</p>
                  <span className="text-xs text-gray-400">
                    {av.comunidade_id ? 'Comunidade' : 'Paróquia'} · {formatarData(av.created_at)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FielAvisos;
