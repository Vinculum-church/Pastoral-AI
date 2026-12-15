/**
 * Versão da política de privacidade em vigor. Vai junto com cada matrícula e fica
 * gravada pelo banco como prova da autorização. Ao mudar o texto da política,
 * troque esta data.
 */
export const POLITICA_VERSAO = '2026-12-13';

export const politicaVersaoLegivel = (v = POLITICA_VERSAO) => {
  const [a, m, d] = v.split('-');
  return d && m && a ? `${d}/${m}/${a}` : v;
};
