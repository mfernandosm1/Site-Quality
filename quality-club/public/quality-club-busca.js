import {consolidateResults,modelIdentity} from './quality-club-identidade.js?v=20261204-id2';
import {markResult,publicSearch} from './quality-club-protecao.js?v=20261204-id2';
/** Public search: no private compatibility data is shipped to anonymous visitors. */
export function initQualityClubSearch({ client } = {}) {
  const form=document.getElementById('qc-public-form');
  const input=document.getElementById('qc-public-input');
  const target=document.getElementById('qc-public-results');
  if(!form||!input||!target)return;
  let sequence=0,timer=null,lastQuery=null,composing=false;
  const delay=250;

  function normalize(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');}
  function labelShort(v){return String(v||'').replace(/\bSamsung\s+Galaxy\s+/gi,'Samsung ').replace(/\bGalaxy\s+/gi,'').trim();}
  function el(tag,cls,content){const e=document.createElement(tag);if(cls)e.className=cls;if(content!=null)e.textContent=String(content);return e;}
  function clear(){target.replaceChildren();}
  function loading(){clear();target.append(el('div','qc-public-loading','Consultando...'));}
  function unknown(){clear();target.append(el('div','qc-public-empty','Nenhum modelo encontrado.'));}
  function problem(message='Consulta indisponível no momento.'){clear();target.append(el('div','qc-public-empty',message));}
  function relationNote(owner,value,notes=[]){
 const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\+/g,' plus ').replace(/[^a-z0-9]+/g,' ').trim().replace(/^samsung galaxy /,'samsung ').replace(/^xiaomi (?=redmi |poco )/,'').replace(/ 4g$/,'');
 const a=norm(owner),b=norm(value);const entry=(Array.isArray(notes)?notes:[]).find(n=>modelIdentity(n.name)===modelIdentity(value));const note=entry?.note;
 if(entry?.managed&&note)return '⚠️ '+String(note).replace(/^⚠️\s*/,'');
 if(b==='samsung a03 core'&&['samsung m13','samsung m23','samsung m23 5g'].includes(a))return '⚠️ esta capa pode cobrir a entrada do fone de ouvido.';
 const cameraGroups=[['iphone 12','iphone 12 pro'],['iphone 13','iphone 14','iphone 15'],['iphone 13 pro','iphone 14 pro'],['redmi note 10 5g','poco m3 pro 5g'],['redmi note 10t 5g','poco m3 pro 5g'],['redmi note 11 pro','redmi note 11 5g']];
 if(cameraGroups.some(g=>a!==b&&g.includes(a)&&g.includes(b)))return '⚠️ use capa sem proteção integrada das câmeras.';
 if(note&&!/tabela.*(?:mesma capa|são a mesma)/i.test(String(note)))return '⚠️ '+String(note).replace(/^⚠️\s*/,'');return '';
}
  function render(rows,mark,suggested=false,casesOnly=false){
    clear();
    rows=consolidateResults(rows).filter(m=>(!casesOnly&&!m.caseOnly&&((Array.isArray(m.screens)&&m.screens.length>0)||m.hasVipScreens===true))||(!m.screenOnly&&((Array.isArray(m.cases)&&m.cases.length>0)||m.hasVipCases===true))).slice(0,5);
    if(!rows.length){unknown();return;}
    if(suggested)target.append(el('div','qc-public-empty','Você quis dizer:'));
    const table=el('div','qc-public-table');
    const head=el('div','qc-public-table-head');head.append(el('span','', 'Modelo do aparelho'),el('span','',casesOnly?'Capas compatíveis':'Compatibilidades'));table.append(head);
    rows.forEach(model=>{
      const row=el('div','qc-public-table-row');
      row.append(el('span','qc-public-model',labelShort(model.name)));
      const details=el('div','qc-public-details');
      for(const [field,title] of (casesOnly?[
        ['cases','Capas compatíveis']
      ]:[
        ['screens','Películas 3D compatíveis'],
        ['cases','Capas compatíveis']
      ])){
        if((model.screenOnly&&field==='cases')||(model.caseOnly&&field==='screens'))continue;
        const values=Array.isArray(model[field])?model[field]:[];
        const locked=field==='cases'?model.hasVipCases===true:model.hasVipScreens===true;
        if(!values.length&&!locked)continue;
        const section=el('div','qc-public-section');
        section.append(el('div','qc-public-section-title',title));
        if(values.length){
          const chips=el('div','qc-public-chips');
          values.forEach(item=>{const suffix=field==='cases'?relationNote(model.name,item,model.caseNotes):'';chips.append(el('span','qc-film-chip',labelShort(item)+(suffix?` — (${suffix})`:'')));});section.append(chips);if((field==='cases'&&model.hasVipCases)||(field==='screens'&&model.hasVipScreens)){const link=el('a','qc-public-vip-link',field==='cases'?'Mais capas na tabela VIP':'Mais películas na tabela VIP');link.href='#planos';section.append(link);}
        }else{
          const vipLink=el('a','qc-public-vip-link','Disponível apenas na tabela VIP');vipLink.href='#planos';vipLink.title='Conhecer os planos VIP';
          vipLink.addEventListener('click',event=>{if(event.button!==0)event.preventDefault();});
          vipLink.addEventListener('auxclick',event=>event.preventDefault());section.append(vipLink);
        }
        details.append(section);
      }
      row.append(details);markResult(row,mark);table.append(row);
    });
    target.append(table);
  }
  async function run(q){
    const serial=++sequence;
    loading();
    try {
      if(serial!==sequence)return;
      const cases=normalize(q).split(' ').some(x=>/^capas?$/.test(x));
      const term=normalize(q).split(' ').filter(x=>!/^capas?$/.test(x)).join(' ');
      if(term.length<2){clear();target.append(el('div','qc-public-empty','Digite pelo menos 2 caracteres.'));return;}
      // O servidor responde apenas com o recorte público solicitado.
      const data=await publicSearch(client,q.trim());
      if(serial!==sequence)return;
      render(data.results.map(item=>({...item,screens:item.screens??(cases?[]:item.compat||[]),cases:item.cases??(cases?item.compat||[]:[])})),data.watermark,data.suggested===true,cases);
    }catch(error){if(serial===sequence){lastQuery=null;problem(error?.message||'Consulta indisponível no momento.');}}

  }
  // Apenas a tabela de resultados bloqueia selecao/copia superficial.
  // Entrada de pesquisa, teclado, navegacao e outras secoes permanecem normais.
  target.addEventListener('contextmenu', event=>event.preventDefault());
  target.addEventListener('selectstart', event=>event.preventDefault());
  target.addEventListener('dragstart', event=>event.preventDefault());
  target.addEventListener('copy', event=>event.preventDefault());
  function cancel(){clearTimeout(timer);timer=null;++sequence;lastQuery=null;clear();}
  function valid(q){return normalize(q).split(' ').filter(x=>!/^capas?$/.test(x)).join(' ').length>=2;}
  function schedule(){
    cancel();if(composing||!valid(input.value))return;
    timer=setTimeout(()=>{timer=null;if(valid(input.value))form.requestSubmit();},delay);
  }
  input.addEventListener('input',schedule);
  input.addEventListener('compositionstart',()=>{composing=true;cancel();});
  input.addEventListener('compositionend',()=>{composing=false;schedule();});
  form.addEventListener('submit',e=>{e.preventDefault();clearTimeout(timer);timer=null;const q=input.value.trim();if(composing||!valid(q)||q===lastQuery)return;lastQuery=q;void run(q);});
  let identity;
  client?.auth.onAuthStateChange((_event,session)=>{const next=session?.user?.id||'';if(identity!==undefined&&identity!==next){cancel();input.value='';}identity=next;});
  if(valid(input.value))schedule();
}
