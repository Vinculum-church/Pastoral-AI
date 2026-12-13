import React from 'react';
import { Calendar, ExternalLink } from 'lucide-react';

const FielLiturgia: React.FC = () => (
  <div className="space-y-6 animate-fade-in">
    <div className="flex items-center gap-3 mb-6">
      <div className="p-3 rounded-xl bg-church-100">
        <Calendar size={28} className="text-church-600" />
      </div>
      <div>
        <h2 className="font-serif text-xl font-semibold text-gray-900">Liturgia</h2>
        <p className="text-sm text-gray-500">Leituras do dia</p>
      </div>
    </div>

    <a
      href="https://liturgiadiaria.cnbb.org.br/"
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center justify-between bg-church-50 rounded-2xl p-6 border border-church-100 hover:bg-church-100 transition-colors"
    >
      <div>
        <h3 className="font-bold text-church-900 mb-1">Liturgia Diária da CNBB</h3>
        <p className="text-sm text-church-700">Leituras, salmo e evangelho de hoje, no site oficial da CNBB.</p>
      </div>
      <ExternalLink size={20} className="text-church-600 shrink-0 ml-4" />
    </a>
  </div>
);

export default FielLiturgia;
