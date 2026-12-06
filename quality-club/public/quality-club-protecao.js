import {commonAliasQuery} from './quality-club-identidade.js?v=20261204-id2';
// Proteção visual, não DRM. Não altera clipboard de Pix, formulários ou navegação.
export function accountMark(user){const id=String(user?.id||'').replace(/-/g,'');return /^[a-f0-9]{32}$/i.test(id)?'ID '+id.slice(0,12).toUpperCase():'VIS '+(globalThis.crypto?.randomUUID?.()||'visitante').replace(/-/g,'').slice(0,10).toUpperCase();}
export function markResult(node,mark){
 const safe=/^(ID [A-F0-9]{12}|VIS [A-F0-9]{10})$/.test(String(mark))?mark:'CONSULTA';
 const time=new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'}).format(new Date());
 node.classList.add('qc-protected-result');
 node.dataset.qcMark='QUALITY CLUB · '+safe;
 const tag=document.createElement('div');tag.className='qc-result-trace';tag.textContent='Quality Club · '+safe+' · '+time;node.append(tag);
}
// Common shorthand for Redmi Note. Keep explicit brands and model variants intact.
export function smartModelQuery(q){
 const text=String(q??'').trim();
 const parts=text.split(/\s+/);const modifiers=parts.filter(p=>/^capas?$/i.test(p));
 const model=parts.filter(p=>!/^capas?$/i.test(p)).join(' ');
 if(/^note\s*\d{1,2}(?:\s+(?:pro|plus|lite|[45]g)|\s*\+)*$/i.test(model))return ['redmi '+model.replace(/^note\s*(\d)/i,'note $1'),...modifiers].join(' ');
 return commonAliasQuery(text);
}
export async function publicSearch(client,q){
 if(!client)throw Error('Consulta temporariamente indisponível.');
 const {data,error}=await client.functions.invoke('quality-club-public-search',{body:{q:smartModelQuery(q)}});
 if(error||!data?.ok||data.access!=='free'||!Array.isArray(data.results)){
  let detail=data;try{if(error?.context?.json)detail=await error.context.json();}catch{}
  throw Error(detail?.message||(error?.context?.status===429?'Limite de consultas atingido. Tente mais tarde.':'Consulta temporariamente indisponível.'));
 }
 return data;
}
