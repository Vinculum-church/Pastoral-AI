import React, { useEffect, useState } from 'react';
import { supabase } from '../services/supabaseClient';

const PUBLIC_MARK = '/storage/v1/object/public/fotos/';
const cache = new Map<string, { url: string; expira: number }>();

/** Extrai o caminho dentro do bucket "fotos" de uma URL salva no banco. */
const caminhoDaFoto = (src: string): string | null => {
  const i = src.indexOf(PUBLIC_MARK);
  return i >= 0 ? decodeURIComponent(src.slice(i + PUBLIC_MARK.length).split('?')[0]) : null;
};

/**
 * Mostra uma foto do bucket privado "fotos" usando link temporário (1 h).
 * As URLs antigas, gravadas como públicas, continuam funcionando: o caminho
 * é extraído delas e trocado por um link assinado.
 */
const FotoImg: React.FC<React.ImgHTMLAttributes<HTMLImageElement> & { src: string }> = ({ src, ...rest }) => {
  const [url, setUrl] = useState('');

  useEffect(() => {
    let ativo = true;
    const caminho = caminhoDaFoto(src);
    if (!caminho || !supabase) {
      setUrl(caminho ? '' : src);
      return;
    }
    const emCache = cache.get(caminho);
    if (emCache && emCache.expira > Date.now()) {
      setUrl(emCache.url);
      return;
    }
    supabase.storage
      .from('fotos')
      .createSignedUrl(caminho, 3600)
      .then(({ data }) => {
        if (!ativo || !data?.signedUrl) return;
        cache.set(caminho, { url: data.signedUrl, expira: Date.now() + 50 * 60 * 1000 });
        setUrl(data.signedUrl);
      });
    return () => {
      ativo = false;
    };
  }, [src]);

  return url ? <img src={url} {...rest} /> : <span className={rest.className} aria-hidden="true" />;
};

export default FotoImg;
