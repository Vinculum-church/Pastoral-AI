import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Church, Lock, Mail, Loader2, Info, BookOpen, Heart, ChevronRight, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { usePastoral } from '../contexts/PastoralContext';
import { PastoralType } from '../types';
import { PASTORAL_CONFIGS } from '../constants';
import { isSupabaseConfigured } from '../services/supabaseClient';

/** Apenas o coordenador cria contas. O catequista recebe convite por e-mail e define a senha no primeiro acesso. */

const PASTORAL_ICONS: Record<PastoralType, React.ReactNode> = {
  [PastoralType.CATEQUESE]: <BookOpen size={28} />,
  [PastoralType.FIEL]: <Heart size={28} />,
  [PastoralType.PASTORAL_CRISTA]: <Church size={28} />,
};

const PASTORAL_COLORS: Record<PastoralType, { bg: string; border: string; text: string; ring: string; iconBg: string }> = {
  [PastoralType.CATEQUESE]: { bg: 'bg-church-50', border: 'border-church-200', text: 'text-church-700', ring: 'ring-church-500', iconBg: 'bg-church-100 text-church-600' },
  [PastoralType.FIEL]: { bg: 'bg-gold-50', border: 'border-gold-200', text: 'text-gold-800', ring: 'ring-gold-500', iconBg: 'bg-gold-100 text-gold-700' },
  [PastoralType.PASTORAL_CRISTA]: { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-800', ring: 'ring-emerald-600', iconBg: 'bg-emerald-100 text-emerald-700' },
};

const Login: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { setPastoralType } = usePastoral();
  const hasSupabase = isSupabaseConfigured();

  const [step, setStep] = useState<'pastoral' | 'credentials'>('pastoral');
  const [selectedPastoral, setSelectedPastoral] = useState<PastoralType | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleContinue = () => {
    if (selectedPastoral) {
      if (selectedPastoral === PastoralType.FIEL) {
        navigate('/fiel');
        return;
      }
      setPastoralType(selectedPastoral);
      setStep('credentials');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const pastoralValue = selectedPastoral || PastoralType.CATEQUESE;
    const result = await login(email, password, undefined, pastoralValue);
    if (!result.success) {
      setError(result.error || 'Erro ao fazer login.');
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-marfim relative overflow-hidden flex items-center justify-center p-4">
      {/* Faixa azul com vitral discreto no topo */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-church-900 via-church-800 to-church-700 rounded-b-[48px]">
        <svg className="absolute left-1/2 -translate-x-1/2 -top-24 w-[420px] h-[420px] text-gold-300/10" viewBox="0 0 200 200" fill="none">
          {Array.from({ length: 16 }).map((_, i) => (
            <line key={i} x1="100" y1="100" x2={100 + 100 * Math.cos((i * Math.PI) / 8)} y2={100 + 100 * Math.sin((i * Math.PI) / 8)} stroke="currentColor" strokeWidth="0.8" />
          ))}
          <circle cx="100" cy="100" r="40" stroke="currentColor" strokeWidth="0.8" />
          <circle cx="100" cy="100" r="70" stroke="currentColor" strokeWidth="0.8" />
        </svg>
      </div>
      <div className="max-w-lg w-full relative">
        <div className="text-center mb-8">
          <div className="mx-auto w-20 h-20 bg-white/10 border border-gold-300/40 rounded-3xl flex items-center justify-center mb-4 text-gold-200 shadow-lg shadow-church-950/30 backdrop-blur">
            <Church size={40} />
          </div>
          <h1 className="font-serif text-4xl font-semibold text-white tracking-tight">PastoriAI</h1>
          <p className="text-church-200 text-sm mt-1 font-medium">Gestão Pastoral Inteligente</p>
          <a href="/fiel" className="inline-block mt-3 text-sm text-gold-200 hover:text-gold-100 font-medium hover:underline">
            Portal do Fiel (acesso sem cadastro)
          </a>
        </div>

        {step === 'pastoral' ? (
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
            <div className="p-8">
              <div className="flex items-center space-x-2 mb-6">
                <Sparkles size={18} className="text-gold-600" />
                <h2 className="font-serif text-xl font-semibold text-gray-900">Selecione sua Pastoral</h2>
              </div>
              <p className="text-sm text-gray-500 mb-6">O sistema se adaptará automaticamente à terminologia e funcionalidades da pastoral escolhida.</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Object.values(PastoralType).map((type) => {
                  const config = PASTORAL_CONFIGS[type];
                  const colors = PASTORAL_COLORS[type];
                  const isSelected = selectedPastoral === type;

                  return (
                    <button
                      key={type}
                      onClick={() => setSelectedPastoral(type)}
                      className={`relative p-5 rounded-xl border-2 transition-all duration-200 text-left group cursor-pointer
                        ${isSelected
                          ? `${colors.bg} ${colors.border} ring-2 ${colors.ring} shadow-md scale-[1.02]`
                          : 'border-gray-100 hover:border-gray-300 hover:shadow-sm bg-white'
                        }`}
                    >
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-3 transition-colors
                        ${colors.iconBg}`}>
                        {PASTORAL_ICONS[type]}
                      </div>
                      <h3 className={`font-bold text-sm mb-1 ${isSelected ? colors.text : 'text-gray-800'}`}>
                        {config.labels.pastoralNome}
                      </h3>
                      <p className="text-[11px] text-gray-500 leading-relaxed">
                        {config.labels.participantes}, {config.labels.lideres}, {config.labels.encontros}
                      </p>
                      {isSelected && (
                        <div className={`absolute top-3 right-3 w-5 h-5 rounded-full flex items-center justify-center ${colors.iconBg}`}>
                          <svg width="10" height="8" viewBox="0 0 10 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="9 1 3.5 6.5 1 4" />
                          </svg>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={handleContinue}
                disabled={!selectedPastoral}
                className="w-full mt-6 bg-church-600 text-white py-3.5 rounded-xl font-bold hover:bg-church-700 transition-all shadow-lg shadow-church-200 flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed transform active:scale-[0.98] cursor-pointer"
              >
                Continuar <ChevronRight size={18} className="ml-1" />
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
            {selectedPastoral && (
              <div className={`${PASTORAL_COLORS[selectedPastoral].bg} px-8 py-4 border-b ${PASTORAL_COLORS[selectedPastoral].border} flex items-center justify-between`}>
                <div className="flex items-center space-x-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${PASTORAL_COLORS[selectedPastoral].iconBg}`}>
                    {React.cloneElement(PASTORAL_ICONS[selectedPastoral] as React.ReactElement, { size: 16 })}
                  </div>
                  <span className={`font-bold text-sm ${PASTORAL_COLORS[selectedPastoral].text}`}>
                    {PASTORAL_CONFIGS[selectedPastoral].labels.pastoralNome}
                  </span>
                </div>
                <button
                  onClick={() => setStep('pastoral')}
                  className="text-xs font-medium text-gray-500 hover:text-gray-700 underline cursor-pointer"
                >
                  Alterar
                </button>
              </div>
            )}

            <div className="p-8">
              <p className="text-xs text-gray-500 mb-5">
                Seu acesso é definido pelo administrador. Administradores: acesse <a href="/admin" className="text-amber-600 hover:underline font-medium">/admin</a>
              </p>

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
                      placeholder="seu.nome@paroquia.com"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Senha</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      type="password"
                      required={hasSupabase}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-church-500 focus:border-transparent outline-none transition-all"
                      placeholder="••••••••"
                    />
                  </div>
                  <p className="text-xs text-right mt-1 text-church-600 hover:underline cursor-pointer">Esqueceu sua senha?</p>
                </div>

                {error && (
                  <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm flex items-start">
                    <Info size={16} className="mr-2 mt-0.5 flex-shrink-0" />
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-church-600 text-white py-3.5 rounded-xl font-bold hover:bg-church-700 transition-all shadow-lg shadow-church-200 flex items-center justify-center disabled:opacity-70 transform active:scale-[0.98] cursor-pointer"
                >
                  {loading ? <Loader2 size={20} className="animate-spin" /> : 'Acessar Sistema'}
                </button>
              </form>

              {/* Mock credentials */}
              {!hasSupabase && (
                <div className="mt-6 pt-6 border-t border-gray-100">
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4">
                    <p className="text-xs text-amber-800 font-medium">Supabase não configurado. Usando dados de demonstração (mock).</p>
                  </div>
                  <p className="text-xs text-center text-gray-500 mb-2">Credenciais de Teste:</p>
                  <div className="flex flex-col space-y-2 text-xs">
                    <button onClick={() => setEmail('coord@paroquia.com')} className="bg-gray-50 p-2.5 rounded-lg text-gray-600 hover:bg-gray-100 text-left border border-gray-200 transition-colors cursor-pointer">
                      <strong>Coordenador:</strong> coord@paroquia.com
                    </button>
                    <button onClick={() => setEmail('cat@paroquia.com')} className="bg-gray-50 p-2.5 rounded-lg text-gray-600 hover:bg-gray-100 text-left border border-gray-200 transition-colors cursor-pointer">
                      <strong>Catequista:</strong> cat@paroquia.com
                    </button>
                    {[
                      ['Catequista da Perseverança', 'perseveranca@paroquia.com'],
                      ['Líder do Grupo de Jovens', 'jovens@paroquia.com'],
                      ['Coordenação da Pastoral Cristã', 'pastoral@paroquia.com'],
                    ].map(([quem, mail]) => (
                      <button key={mail} onClick={() => setEmail(mail)} className="bg-gray-50 p-2.5 rounded-lg text-gray-600 hover:bg-gray-100 text-left border border-gray-200 transition-colors cursor-pointer">
                        <strong>{quem}:</strong> {mail}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;
