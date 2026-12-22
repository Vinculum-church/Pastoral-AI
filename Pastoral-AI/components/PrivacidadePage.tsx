import React from 'react';
import { politicaVersaoLegivel } from '../services/privacidade';
import { ShieldCheck } from 'lucide-react';

/**
 * Política de privacidade (rascunho para revisão jurídica antes do lançamento).
 * Pontos em aberto para a paróquia/Mitra confirmar estão marcados em
 * PENDENCIAS_PRIVACIDADE no fim deste arquivo; nada disso aparece na tela.
 */
const Secao: React.FC<{ titulo: string; children: React.ReactNode }> = ({ titulo, children }) => (
  <section className="space-y-2">
    <h2 className="font-bold text-gray-900">{titulo}</h2>
    <div className="text-sm text-gray-600 space-y-2 leading-relaxed">{children}</div>
  </section>
);

const PrivacidadePage: React.FC = () => (
  <div className="min-h-screen bg-gradient-to-br from-church-50 via-white to-gray-50 p-4">
    <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-sm border border-gray-100 p-8 space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-xl bg-church-100">
          <ShieldCheck size={28} className="text-church-600" />
        </div>
        <div>
          <h1 className="font-serif text-2xl font-semibold text-gray-900">Privacidade</h1>
          <p className="text-sm text-gray-500">Como o Vínculo trata os seus dados · versão de {politicaVersaoLegivel()}</p>
        </div>
      </div>

      <Secao titulo="Quem cuida dos dados">
        <p>
          Os dados enviados pelo Vínculo pertencem à paróquia que você escolheu, que é a responsável
          (controladora) por eles. O aplicativo é a ferramenta que a paróquia usa para organizar a vida pastoral.
        </p>
      </Secao>

      <Secao titulo="Que dados coletamos">
        <p>Para ver avisos e horários, não pedimos cadastro. Seu e-mail e a comunidade escolhida ficam só no seu aparelho.</p>
        <p>
          Na matrícula da catequese, pedimos o nome e a data de nascimento do catequizando, os nomes e telefones
          dos responsáveis, os sacramentos já recebidos e observações que vocês quiserem informar.
        </p>
        <p>Coordenadores e catequistas têm nome, e-mail e telefone cadastrados para acessar o sistema.</p>
      </Secao>

      <Secao titulo="Para que usamos">
        <p>
          Só para a vida pastoral da paróquia: organizar turmas, registrar presença, avisar as famílias e
          entrar em contato sobre a matrícula. Não vendemos nem compartilhamos dados com terceiros para publicidade.
        </p>
        <p>
          Informações sobre fé e sacramentos são dados sensíveis pela LGPD (Lei 13.709/2018, art. 5º, II), e dados
          de crianças e adolescentes são tratados no melhor interesse deles, com o consentimento do responsável (art. 14).
        </p>
      </Secao>

      <Secao titulo="Quem vê">
        <p>
          Cada coordenador vê apenas os dados da própria comunidade. Fotos ficam guardadas de forma privada e só
          aparecem para a equipe da paróquia.
        </p>
      </Secao>

      <Secao titulo="Seus direitos">
        <p>
          Você pode pedir para ver, corrigir ou apagar os seus dados, ou retirar o consentimento, falando com a
          secretaria da sua paróquia.
        </p>
      </Secao>

      <p className="text-xs text-center text-gray-400 pt-4">
        <a href="/fiel" className="text-church-600 hover:underline">Voltar</a>
      </p>
    </div>
  </div>
);

export default PrivacidadePage;

/*
PENDENCIAS_PRIVACIDADE (para a paróquia/Mitra decidir antes do lançamento):
- Nome e CNPJ do controlador (paróquia ou Mitra Arquidiocesana) e canal oficial de contato.
- Prazo de guarda dos dados de matrícula e de catequizandos que saíram.
- Revisão deste texto por advogado.
*/
