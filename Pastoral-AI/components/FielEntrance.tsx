import React, { useState, useEffect } from 'react';
import { Church, Mail, MapPin, Loader2, ChevronRight, Heart } from 'lucide-react';
import { useFiel } from '../contexts/FielContext';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { MOCK_PAROQUIAS, MOCK_COMUNIDADES } from '../constants';
import { Paroquia, Comunidade } from '../types';

const FielEntrance: React.FC = () => {
  const { setSession } = useFiel();
  const hasDb = isSupabaseConfigured();
  const [email, setEmail] = useState('');
  const [paroquiaId, setParoquiaId] = useState('');
  const [comunidadeId, setComunidadeId] = useState('');
  const [paroquias, setParoquias] = useState<Paroquia[]>([]);
  const [allComunidades, setAllComunidades] = useState<Comunidade[]>([]);
  const [comunidades, setComunidades] = useState<Comunidade[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [erroCarga, setErroCarga] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      if (hasDb) {
        try {
          const res = await fetch('/api/public/paroquias-comunidades');
          const data = await res.json();
          const dbParoquias = (data.paroquias || []).map((r: any) => ({
            id: r.id,
            diocese_id: '',
            nome: r.nome,
            endereco: r.endereco || '',
            telefone: r.telefone || '',
          }));
          const dbComunidades = (data.comunidades || []).map((r: any) => ({
            id: r.id,
            paroquia_id: r.paroquia_id,
            nome: r.nome,
            padroeiro: r.padroeiro || '',
          }));
          if (dbParoquias.length > 0) {
            setParoquias(dbParoquias);
            setAllComunidades(dbComunidades);
            setParoquiaId(dbParoquias[0].id);
            setLoadingData(false);
            return;
          }
        } catch (err) {
          console.error('Erro ao buscar paróquias/comunidades:', err);
        }
      }
      if (hasDb) {
        // Com banco configurado, nunca cair em paróquias de demonstração:
        // o fiel enviaria matrícula para uma comunidade que não existe.
        setErroCarga(true);
        setLoadingData(false);
        return;
      }
      setParoquias(MOCK_PAROQUIAS);
      setAllComunidades(MOCK_COMUNIDADES);
      if (MOCK_PAROQUIAS.length > 0) setParoquiaId(MOCK_PAROQUIAS[0].id);
      setLoadingData(false);
    };
    loadData();
  }, [hasDb]);

  useEffect(() => {
    const filtered = allComunidades.filter(c => c.paroquia_id === paroquiaId);
    setComunidades(filtered);
    setComunidadeId(filtered.length > 0 ? filtered[0].id : '');
  }, [paroquiaId, allComunidades]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !paroquiaId || !comunidadeId) return;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return;
    }

    setLoading(true);
    const paroquia = paroquias.find(p => p.id === paroquiaId);
    const comunidade = comunidades.find(c => c.id === comunidadeId);
    if (paroquia && comunidade) {
      setSession({
        email: email.trim(),
        paroquiaId,
        paroquiaNome: paroquia.nome,
        comunidadeId,
        comunidadeNome: comunidade.nome,
      });
    }
    setLoading(false);
  };

  const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  return (
    <div className="min-h-screen bg-gradient-to-br from-church-50 via-white to-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="mx-auto w-16 h-16 bg-gradient-to-br from-church-600 to-church-800 rounded-2xl flex items-center justify-center mb-4 text-white shadow-lg shadow-church-200">
            <Heart size={32} />
          </div>
          <h1 className="font-serif text-3xl font-semibold text-gray-900 tracking-tight">Portal do Fiel</h1>
          <p className="text-gray-500 text-sm mt-1 font-medium">Acesso sem cadastro</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
          <div className="p-8">
            <p className="text-sm text-gray-500 mb-6">
              Informe seu e-mail e selecione sua paróquia e comunidade para acessar o conteúdo pastoral.
            </p>

            {erroCarga && (
              <div className="bg-red-50 text-red-700 p-3 rounded-xl text-sm mb-5">
                Não foi possível carregar as paróquias agora. Tente de novo em alguns minutos.
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">E-mail</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-church-500 focus:border-transparent outline-none transition-all"
                    placeholder="seu.email@exemplo.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Paróquia</label>
                <div className="relative">
                  <Church className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                  <select
                    value={paroquiaId}
                    onChange={(e) => setParoquiaId(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-church-500 focus:border-transparent outline-none transition-all appearance-none bg-white"
                  >
                    {paroquias.map(p => (
                      <option key={p.id} value={p.id}>{p.nome}</option>
                    ))}
                  </select>
                  <ChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 rotate-90 pointer-events-none" size={18} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Comunidade</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                  <select
                    value={comunidadeId}
                    onChange={(e) => setComunidadeId(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-church-500 focus:border-transparent outline-none transition-all appearance-none bg-white"
                  >
                    {comunidades.map(c => (
                      <option key={c.id} value={c.id}>{c.nome}</option>
                    ))}
                  </select>
                  <ChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 rotate-90 pointer-events-none" size={18} />
                </div>
              </div>

              <button
                type="submit"
                disabled={!isValidEmail || !paroquiaId || !comunidadeId || loading || loadingData}
                className="w-full bg-church-600 text-white py-3.5 rounded-xl font-bold hover:bg-church-700 transition-all shadow-lg shadow-church-200 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed transform active:scale-[0.98]"
              >
                {loading || loadingData ? <Loader2 size={20} className="animate-spin" /> : 'Entrar'}
              </button>
            </form>

            <p className="text-xs text-center text-gray-400 mt-6">
              <a href="/" className="text-church-600 hover:underline">Voltar ao login</a>
              {' · '}
              <a href="/privacidade" className="text-church-600 hover:underline">Privacidade</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FielEntrance;
