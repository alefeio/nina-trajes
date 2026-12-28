import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { FiHeart, FiSearch, FiSliders, FiX, FiArrowUpRight, FiChevronLeft, FiChevronRight, FiMaximize2, FiMinimize2, FiShare2, FiCheck, FiPlay } from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';
import type { Destino, Pacote, PacoteMidia } from '../types';
import { contact } from './NinaStorefront';

type Entry = { dress: Pacote; collection: Destino };
const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const isVideo = (url: string) => /\/video\/|\.(mp4|mov|webm|ogg)([?#]|$)/i.test(url);
const clean = (value: unknown) => typeof value === 'string' ? value.replace(/<\/(?:p|div|li|h[1-6])>|<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ') .replace(/&amp;/g, '&').replace(/[ \t]+/g,' ').replace(/\n\s*\n(?:\s*\n)*/g,'\n\n').trim() : '';
const details = (p: Pacote) => clean(p.description?.html ?? p.description);
const colors = [
  { name: 'Vermelho / vinho', rx: /\b(vermelh\w*|rubi|vinho|scarlat\w*|scarlett|red)\b/ },
  { name: 'Rosa', rx: /\b(rosa|rose|pink|rosado)\b/ },
  { name: 'Azul', rx: /\b(azul|serenity|blue)\b/ },
  { name: 'Verde', rx: /\b(verde|esmeralda|green)\b/ },
  { name: 'Preto', rx: /\b(preto|black|noir)\b/ },
  { name: 'Roxo / lilás', rx: /\b(roxo|lilas|lavanda|purple)\b/ },
  { name: 'Terracota', rx: /\b(terracota|terroso)\b/ },
  { name: 'Branco / off-white', rx: /\b(branc\w*|off.white|marfim)\b/ },
];
const colorText = (p: Pacote) => fold([p.title, p.subtitle || '', details(p)].join(' '));
const coverPhoto = (p: Pacote) => p.fotos.find(f => !isVideo(f.url)) || p.fotos[0];
export const dressUrl = (d: Destino, p: Pacote) => '/vestidos/' + encodeURIComponent(d.slug) + '/' + encodeURIComponent(p.slug);
const canonical = (path: string) => 'https://ninatrajes.com.br' + path;
const stats = (kind: string, pacoteId: string) => { void fetch('/api/stats/' + kind, {method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({pacoteId})}).catch(()=>{}); };

function Photo({ media, title, full = false }: { media?: PacoteMidia; title: string; full?: boolean }) {
  if (!media) return <div className="nina-photo-placeholder">Foto em breve</div>;
  return isVideo(media.url) ? <video src={media.url} muted={!full} playsInline controls={full} preload="metadata" aria-label={title} /> :
    // Existing Cloudinary assets use their original aspect ratio; no forced crop of the dress.
    <img src={media.url} alt={title} loading={full ? 'eager' : 'lazy'} decoding="async" />;
}

export function NinaDressDetail({ dress, url, onClose, saved, onSave }: { dress: Pacote; url: string; onClose?: () => void; saved?: boolean; onSave?: () => void }) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState('50% 50%');
  const [copied, setCopied] = useState(false);
  const [localSaved,setLocalSaved]=useState(false);
  useEffect(()=>{if(!onSave)try{
    const list=JSON.parse(localStorage.getItem('nina-favorites-v1')||'[]');
    setLocalSaved(Array.isArray(list)&&list.includes(dress.id));
  }catch{}},[dress.id,onSave]);
  const effectiveSaved=onSave?Boolean(saved):localSaved;
  const saveStandalone=()=>{
    if(onSave){onSave();return;}
    const next=!localSaved;
    setLocalSaved(next);
    try{
      const value=JSON.parse(localStorage.getItem('nina-favorites-v1')||'[]');
      const list:Array<string>=Array.isArray(value)?value.filter(x=>typeof x==='string'):[];
      localStorage.setItem('nina-favorites-v1',JSON.stringify(next?[...new Set([...list,dress.id])]:list.filter(id=>id!==dress.id)));
      const key='pacote-'+dress.id+'-liked';if(next&&!localStorage.getItem(key)){localStorage.setItem(key,'true');stats('pacote-like',dress.id);}
    }catch{}
  };
  const image = dress.fotos[index];
  const many = dress.fotos.length > 1;
  const previous = () => { setIndex(i => (i - 1 + dress.fotos.length) % dress.fotos.length); setZoom(false);setOrigin('50% 50%'); };
  const next = () => { setIndex(i => (i + 1) % dress.fotos.length); setZoom(false);setOrigin('50% 50%'); };
  const dialog = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!onClose) return;
    const old = document.body.style.overflow;
    const active = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden'; close.current?.focus();
    return () => { document.body.style.overflow = old; active?.focus(); };
  }, [onClose]);
  useEffect(() => {
    if (!onClose) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { if (zoom) setZoom(false); else onClose(); }
      if (zoom && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) {
        e.preventDefault();
        const [x,y] = origin.split(' ').map(parseFloat);
        const dx=e.key==='ArrowLeft'?-10:e.key==='ArrowRight'?10:0;
        const dy=e.key==='ArrowUp'?-10:e.key==='ArrowDown'?10:0;
        setOrigin(Math.min(100,Math.max(0,x+dx))+'% '+Math.min(100,Math.max(0,y+dy))+'%');
      } else if (many && e.key === 'ArrowLeft') previous();
      else if (many && e.key === 'ArrowRight') next();
      if (e.key === 'Tab' && dialog.current) {
        const focus = Array.from(dialog.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),video[controls]'));
        const first=focus[0], last=focus[focus.length-1];
        if(e.shiftKey && document.activeElement===first){e.preventDefault();last?.focus();}
        else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first?.focus();}
      }
    };
    window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key);
  });
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({title: dress.title + ' | Nina Trajes',url});
      else { await navigator.clipboard.writeText(url); setCopied(true); }
      stats('pacote-shared',dress.id);
    } catch { /* dismissal or clipboard failure; direct URL remains available */ }
  };
  const contents = <div className="nina-detail-inner" ref={dialog} role={onClose ? 'dialog' : undefined} aria-modal={onClose ? true : undefined} aria-labelledby="nina-detail-title">
    {onClose && <button ref={close} className="nina-icon nina-detail-close" onClick={onClose} aria-label="Fechar detalhes"><FiX /></button>}
    <div className="nina-detail-media">
      <div className={'nina-detail-image' + (zoom ? ' is-zoomed' : '')}
        onPointerMove={e => {if(!zoom)return;const r=e.currentTarget.getBoundingClientRect();setOrigin(Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100))+'% '+Math.max(0,Math.min(100,(e.clientY-r.top)/r.height*100))+'%');}}
        style={{'--zoom-origin':origin} as React.CSSProperties}>
        <Photo key={image?.id} media={image} title={dress.title + ' — imagem ' + (index+1)} full />
      </div>
      <div className="nina-detail-photo-tools" aria-label="Controles da foto">
        {many && <button className="nina-icon nina-prev" aria-label="Foto anterior" onClick={previous}><FiChevronLeft/></button>}
        {image && !isVideo(image.url) && <button className="nina-icon nina-zoom-button" aria-pressed={zoom} onClick={()=>{setZoom(v=>!v);setOrigin('50% 50%');}} aria-label={zoom ? 'Reduzir foto' : 'Ampliar foto'}>{zoom ? <FiMinimize2/> : <FiMaximize2/>}<span>{zoom ? 'Reduzir' : 'Ampliar'}</span></button>}
        {many && <button className="nina-icon nina-next" aria-label="Próxima foto" onClick={next}><FiChevronRight/></button>}
      </div>
      {many && <div className="nina-thumbnails" aria-label="Fotos do vestido">{dress.fotos.map((f,i)=><button key={f.id} className={i===index?'selected':''} aria-label={'Ver foto '+(i+1)} aria-pressed={i===index} onClick={()=>{setIndex(i);setZoom(false);setOrigin('50% 50%');}}><Photo media={f} title={'Foto '+(i+1)} /></button>)}</div>}
      <small className="nina-photo-counter">{dress.fotos.length ? index+1+' / '+dress.fotos.length+' · ' : ''}{zoom ? 'Mova o dedo ou cursor para ver os detalhes' : 'Veja o caimento e os detalhes do modelo'}</small>
    </div>
    <div className="nina-detail-copy">
      <span className="nina-eyebrow">COLEÇÃO NINA TRAJES</span><h2 id="nina-detail-title">{dress.title}</h2>
      {dress.subtitle && <p className="nina-detail-subtitle">{dress.subtitle}</p>}
      <div className="nina-detail-book"><p>Consulte tamanho, valor e disponibilidade para a data do seu evento.</p><a className="nina-primary" href={contact('Olá! Gostaria de consultar o vestido '+dress.title+' para meu evento. '+url)} target="_blank" rel="noreferrer" onClick={()=>stats('pacote-whatsapp',dress.id)}><FaWhatsapp/> Consultar disponibilidade <FiArrowUpRight/></a><small>Atendimento em Belém, mediante agendamento.</small></div>
      <div className="nina-detail-actions">
        <button className="nina-secondary" onClick={saveStandalone} aria-pressed={effectiveSaved}><FiHeart fill={effectiveSaved?'currentColor':'none'}/>{effectiveSaved?'Salvo':'Salvar'}</button>
        <button className="nina-secondary" onClick={share}>{copied?<FiCheck/>:<FiShare2/>}{copied?'Link copiado':'Compartilhar'}</button>
      </div>
      {details(dress) && <div className="nina-dress-description"><h3>Detalhes do modelo</h3><p>{clean(dress.description?.html ?? dress.description).replace(/\s*•\s*/g,'\n• ')}</p></div>}
    </div>
  </div>;
  return onClose ? <div className="nina-overlay" onClick={e=>{if(e.target===e.currentTarget)onClose();}}>{contents}</div> : contents;
}

export default function NinaGallery({ destinos }: { destinos: Destino[] }) {
  const router = useRouter();
  const [query,setQuery]=useState('');
  const [color,setColor]=useState('');
  const [collection,setCollection]=useState('');
  const [saved,setSaved]=useState<string[]>([]);
  const [onlySaved,setOnlySaved]=useState(false);
  const [selected,setSelected]=useState<Entry|null>(null);
  const [storageReady,setStorageReady]=useState(false);
  const entries = useMemo(()=>destinos.filter(d=>!d.deletedAt).flatMap(d=>d.pacotes.filter(p=>!p.deletedAt).map(dress=>({dress,collection:d}))),[destinos]);
  useEffect(()=>{try{const raw=JSON.parse(localStorage.getItem('nina-favorites-v1')||'[]');if(Array.isArray(raw))setSaved(raw.filter(x=>typeof x==='string'));}catch{}setStorageReady(true);},[]);
  useEffect(()=>{if(storageReady)try{localStorage.setItem('nina-favorites-v1',JSON.stringify(saved));}catch{}},[saved,storageReady]);
  // Older catalog URLs with either a slug or id still open the relevant garment.
  useEffect(()=>{
    if(!router.isReady)return;
    const key=router.query.pacoteId || router.query.pacoteSlug;
    if(typeof key==='string'){const item=entries.find(e=>e.dress.id===key||e.dress.slug===key||key.endsWith('-'+e.dress.id));if(item)setSelected(item);}
  },[router.isReady,router.query.pacoteId,router.query.pacoteSlug,entries]);
  useEffect(()=>{
    if(!router.isReady)return;
    const slug=router.query.colecao;
    if(typeof slug==='string'){const d=destinos.find(x=>x.slug===slug||x.id===slug||slug.endsWith('-'+x.id));if(d)setCollection(d.id);}
  },[router.isReady,router.query.colecao,destinos]);
  const toggle=(e:Entry)=>{const exists=saved.includes(e.dress.id);setSaved(prev=>exists?prev.filter(x=>x!==e.dress.id):[...prev,e.dress.id]);if(!exists){try{const key='pacote-'+e.dress.id+'-liked';if(!localStorage.getItem(key)){localStorage.setItem(key,'true');stats('pacote-like',e.dress.id);}}catch{}}};
  const favorites=entries.filter(e=>saved.includes(e.dress.id));
  const availableColors=colors.filter(c=>entries.some(e=>c.rx.test(colorText(e.dress))));
  const visible=entries.filter(e=>(!query||fold([e.dress.title,e.dress.subtitle||'',details(e.dress),e.collection.title].join(' ')).includes(fold(query.trim())))&&(!color||colors.find(c=>c.name===color)?.rx.test(colorText(e.dress)))&&(!collection||e.collection.id===collection)&&(!onlySaved||saved.includes(e.dress.id)));
  const reset=()=>{setQuery('');setColor('');setCollection('');setOnlySaved(false);};
  const close=useRef(()=>{});close.current=()=>{setSelected(null);if(router.query.pacoteId||router.query.pacoteSlug)void router.replace(router.pathname,undefined,{shallow:true,scroll:false});};
  const closeDetail=useRef(()=>close.current()).current;
  const open=(entry:Entry)=>{setSelected(entry);stats('item-view',entry.dress.id);};
  const sendFavorites=()=>contact('Olá! Gostaria de consultar disponibilidade e agendar uma prova dos seguintes modelos:\n'+favorites.map(e=>'• '+e.dress.title+' — '+canonical(dressUrl(e.collection,e.dress))).join('\n'));
  return <section className="nina-gallery" id="colecao" aria-labelledby="collection-title">
    <div className="nina-section-heading"><div><span className="nina-eyebrow">ENCONTRE O SEU LOOK</span><h2 id="collection-title">A coleção <em>Nina.</em></h2><p>Casamentos, formaturas e celebrações. Escolha com calma, compare e veja cada detalhe.</p></div>
    <button className={'nina-secondary nina-favorite-filter'+(onlySaved?' active':'')} aria-pressed={onlySaved} onClick={()=>setOnlySaved(v=>!v)}><FiHeart fill={onlySaved?'currentColor':'none'}/> Favoritos <span>{favorites.length}</span></button></div>
    <div className="nina-filters"><label className="nina-search"><FiSearch/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar por nome, cor ou estilo" aria-label="Buscar vestidos"/></label>
      {availableColors.length>0&&<label className="nina-select"><FiSliders/><select value={color} onChange={e=>setColor(e.target.value)} aria-label="Filtrar por cor"><option value="">Todas as cores</option>{availableColors.map(c=><option key={c.name}>{c.name}</option>)}</select></label>}
      {destinos.filter(d=>!d.deletedAt&&d.pacotes.length).length>1&&<label className="nina-select"><select value={collection} aria-label="Filtrar por coleção" onChange={e=>setCollection(e.target.value)}><option value="">Todas as coleções</option>{destinos.filter(d=>!d.deletedAt&&d.pacotes.length).map(d=><option value={d.id} key={d.id}>{d.title}</option>)}</select></label>}
      {(query||color||collection||onlySaved)&&<button className="nina-clear" onClick={reset}>Limpar filtros <FiX/></button>}
    </div>
    <div className="nina-results"><span role="status">{visible.length} {visible.length===1?'modelo':'modelos'}{onlySaved?' salvo(s)':''}</span>{favorites.length>0&&<a href={sendFavorites()} target="_blank" rel="noreferrer" className="nina-text-link"><FaWhatsapp/> Enviar seleção ({favorites.length}) <FiArrowUpRight/></a>}</div>
    <div className="nina-dress-grid">
      {visible.map(e=>{const p=e.dress;const f=coverPhoto(p);const favorite=saved.includes(p.id);return <article className="nina-dress-card" key={p.id}>
        <div className="nina-card-image">
          <Link href={dressUrl(e.collection,p)} onClick={event=>{if(!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey){event.preventDefault();open(e);}}} aria-label={'Ver detalhes de '+p.title}><Photo media={f} title={p.title}/>{f&&isVideo(f.url)&&<span className="nina-video-mark"><FiPlay/> Vídeo</span>}</Link>
        </div>
        <div className="nina-card-tools" aria-label="Ações do vestido">
          <button className={'nina-icon nina-card-heart'+(favorite?' active':'')} onClick={()=>toggle(e)} aria-label={(favorite?'Remover dos favoritos: ':'Salvar nos favoritos: ')+p.title} aria-pressed={favorite}><FiHeart fill={favorite?'currentColor':'none'}/></button>
          <button className="nina-icon nina-card-zoom" onClick={()=>open(e)} aria-label={'Ampliar '+p.title}><FiMaximize2/></button>
        </div>
        <div className="nina-card-info"><span>{e.collection.title}</span><h3><Link href={dressUrl(e.collection,p)} onClick={event=>{if(!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey){event.preventDefault();open(e);}}}>{p.title}</Link></h3>{p.subtitle&&<p>{p.subtitle}</p>}<button className="nina-card-link" onClick={()=>open(e)}>Ver vestido <FiArrowUpRight/></button></div>
      </article>;})}
    </div>
    {!visible.length&&<div className="nina-empty"><FiSearch/><h3>{entries.length?'Nenhum modelo encontrado':'Coleção temporariamente indisponível'}</h3><p>{entries.length?'Experimente limpar os filtros ou selecionar outra cor.':'Converse com nossa equipe para conhecer os vestidos.'}</p>{entries.length?<button className="nina-secondary" onClick={reset}>Ver todos</button>:<a className="nina-primary" href={contact()} target="_blank" rel="noreferrer">Falar pelo WhatsApp</a>}</div>}
    {selected&&<NinaDressDetail key={selected.dress.id} dress={selected.dress} url={canonical(dressUrl(selected.collection,selected.dress))} onClose={closeDetail} saved={saved.includes(selected.dress.id)} onSave={()=>toggle(selected)}/>}
  </section>;
}
