import React, { createContext, useContext, useState, ReactNode } from 'react';
import { PastoralType, PastoralConfig, PastoralLabels } from '../types';
import { PASTORAL_CONFIGS } from '../constants';
import { configDoSegmento } from '../services/termos';

interface PastoralContextType {
  pastoralType: PastoralType;
  setPastoralType: (type: PastoralType) => void;
  config: PastoralConfig;
  labels: PastoralLabels;
  /** Segmento da tela aberta (vem da turma ativa); define as palavras usadas no app. */
  segmento: string | null;
  setSegmento: (nome: string | null) => void;
}

const PastoralContext = createContext<PastoralContextType | undefined>(undefined);

function normalizePastoralType(type: PastoralType | string): PastoralType {
  if (type === 'perseveranca') return PastoralType.CATEQUESE;
  if (Object.values(PastoralType).includes(type as PastoralType)) return type as PastoralType;
  return PastoralType.CATEQUESE;
}

export const PastoralProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [pastoralType, _setPastoralType] = useState<PastoralType>(PastoralType.CATEQUESE);

  const setPastoralType = (type: PastoralType | string) => {
    _setPastoralType(normalizePastoralType(type));
  };

  const [segmento, setSegmento] = useState<string | null>(null);

  // Com segmento conhecido, as palavras vêm do dicionário de termos; sem ele, da pastoral.
  const config = React.useMemo(
    () => (segmento ? configDoSegmento(segmento) : PASTORAL_CONFIGS[pastoralType]),
    [segmento, pastoralType]
  );
  const labels = config.labels;

  return (
    <PastoralContext.Provider value={{ pastoralType, setPastoralType, config, labels, segmento, setSegmento }}>
      {children}
    </PastoralContext.Provider>
  );
};

export const usePastoral = () => {
  const context = useContext(PastoralContext);
  if (context === undefined) {
    throw new Error('usePastoral must be used within a PastoralProvider');
  }
  return context;
};
