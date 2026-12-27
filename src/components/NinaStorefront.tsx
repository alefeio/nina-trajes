import Link from 'next/link';
import { useEffect, useState, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { FiMenu, FiX, FiArrowUpRight, FiArrowDown, FiInstagram, FiHeart, FiShoppingBag, FiMapPin, FiCalendar } from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';
import type { MenuItem, FaqItem } from '../types';

export const contact = (message = 'Olá! Gostaria de conhecer os modelos da Nina Trajes e agendar minha prova.') =>
  'https://wa.me/5591983169340?text=' + encodeURIComponent(message);

const links = [
  { text: 'Coleção', url: '/#colecao' },
  { text: 'Como funciona', url: '/#sobre' },
  { text: 'Dúvidas', url: '/#faq' },
  { text: 'Contato', url: '/#localizacao' },
];

export function NinaNav({ menu }: { menu: MenuItem | null }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const { data: session } = useSession();
  useEffect(() => {
    if (!open) return;
    const handle = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); trigger.current?.focus(); } };
    document.addEventListener('keydown', handle);
    return () => document.removeEventListener('keydown', handle);
  }, [open]);
  const extra = (menu?.links || []).filter(l => l.url.startsWith('/') && l.url !== '/' && l.url !== '/catalogo');
  return <header className="nina-nav">
    <a href="#conteudo" className="nina-skip">Pular para o conteúdo</a>
    <div className="nina-nav-inner">
      <Link href="/" className="nina-brand" aria-label="Nina Trajes — início">
        <span className="nina-brand-lockup">{menu?.logoUrl && <img src={menu.logoUrl} width={42} height={42} alt="" />}<span><span className="nina-brand-name">nina<span>trajes</span></span><small>ALUGUEL DE VESTIDOS</small></span></span>
      </Link>
      <nav aria-label="Navegação principal" className="nina-nav-links">
        {links.map(l => <Link key={l.url} href={l.url}>{l.text}</Link>)}
        {extra.map(l => <Link key={l.id} href={l.url}>{l.text}</Link>)}
        {session && <Link href="/admin">Administração</Link>}
      </nav>
      <a className="nina-nav-contact" aria-label="Agendar prova pelo WhatsApp" href={contact()} target="_blank" rel="noreferrer"><FaWhatsapp /> <span>Agendar prova</span></a>
      <button ref={trigger} type="button" className="nina-mobile-toggle nina-icon" aria-expanded={open} aria-controls="nina-mobile-menu" aria-label={open ? 'Fechar menu' : 'Abrir menu'} onClick={() => setOpen(v => !v)}>{open ? <FiX /> : <FiMenu />}</button>
    </div>
    {open && <nav id="nina-mobile-menu" className="nina-mobile-menu" aria-label="Menu móvel">
      {links.map(l => <Link key={l.url} href={l.url} onClick={() => setOpen(false)}>{l.text}</Link>)}
      {extra.map(l => <Link key={l.id} href={l.url} onClick={() => setOpen(false)}>{l.text}</Link>)}
      {session && <Link href="/admin" onClick={() => setOpen(false)}>Administração</Link>}
      <a href={contact()} target="_blank" rel="noreferrer">Agendar pelo WhatsApp <FiArrowUpRight /></a>
    </nav>}
  </header>;
}

export function NinaHero({ imageUrl = "/images/banner/noiva-editorial.webp" }: { imageUrl?: string }) {
  return <section className="nina-hero" id="inicio" aria-labelledby="hero-title">
    <div className="nina-hero-copy">
      <span className="nina-eyebrow"><span className="nina-dot" /> ALUGUEL DE VESTIDOS · BELÉM E BARCARENA</span>
      <h1 id="hero-title">Momentos únicos.<br/><em>Vestidos à altura.</em></h1>
      <p>Encontre o vestido que combina com você. Escolha os seus favoritos e experimente no conforto de casa, em Belém.</p>
      <div className="nina-hero-actions">
        <a href="#colecao" className="nina-primary">Explorar coleção <FiArrowDown /></a>
        <a href={contact()} target="_blank" rel="noreferrer" className="nina-text-link">Agendar minha prova <FiArrowUpRight /></a>
      </div>
      <span className="nina-hero-note">A beleza de vestir uma ocasião especial.</span>
    </div>
    <div className="nina-hero-photo">
      <img src={imageUrl} width={1200} height={1600} alt={imageUrl === "/images/banner/noiva-editorial.webp" ? "Noiva com vestido branco de saia fluida, mangas em renda, véu e cauda" : "Vestido em destaque da Nina Trajes"} fetchPriority="high" />
    </div>
  </section>;
}

export function NinaExperience() {
  return <section id="sobre" className="nina-experience">
    <div className="nina-experience-intro">
      <span className="nina-eyebrow">O SEU MOMENTO, DO SEU JEITO</span>
      <h2>O vestido perfeito.<br/><em>Sem sair de casa.</em></h2>
      <p>A nossa experiência foi pensada para você escolher com calma, sentir o caimento e viver a sua ocasião com confiança.</p>
      <a href={contact()} target="_blank" rel="noreferrer" className="nina-primary">Agendar prova em casa <FiArrowUpRight /></a>
      <small>Prova delivery disponível em Belém. Em Barcarena, consulte as opções de retirada e atendimento.</small>
    </div>
    <div className="nina-steps">
      {[{icon: FiHeart, title:'Escolha os favoritos', body:'Explore o catálogo e salve os modelos que mais combinam com a sua ocasião.'},
      {icon: FiCalendar, title:'Combine a sua prova', body:'Envie sua seleção pelo WhatsApp e informe a data do evento para consultarmos a disponibilidade.'},
      {icon: FiShoppingBag, title:'Vista seu momento', body:'Experimente, escolha o vestido e combine a entrega, o aluguel e a devolução com nossa equipe.'}].map((s,i) =>
        <article key={s.title}><div className="nina-step-number">0{i+1}<s.icon /></div><div><h3>{s.title}</h3><p>{s.body}</p></div></article>)}
    </div>
  </section>;
}

export function NinaFaq({ faqs }: { faqs: FaqItem[] }) {
  return <section className="nina-faq" id="faq">
    <div><span className="nina-eyebrow">TUDO O QUE VOCÊ PRECISA SABER</span><h2>Suas dúvidas,<br/><em>respondidas.</em></h2><p>Quer ajuda para escolher? Estamos à disposição pelo WhatsApp.</p></div>
    <div className="nina-faq-list">{faqs.map(f => <details key={f.id}><summary>{f.pergunta}<span aria-hidden="true">+</span></summary><p>{f.resposta}</p></details>)}
      {!faqs.length && <p>Converse com a equipe para obter informações sobre modelos, preços e provas.</p>}
    </div>
  </section>;
}

export function NinaFooter() {
  return <footer id="localizacao" className="nina-footer">
    <div className="nina-footer-grid"><div><Link href="/" className="nina-brand"><span className="nina-brand-name">nina<span>trajes</span></span><small>ALUGUEL DE VESTIDOS</small></Link><p>Para os dias que ficam na memória.</p></div>
    <div><h3>Explore</h3><Link href="/#colecao">Coleção</Link><Link href="/#sobre">Como funciona</Link><Link href="/#faq">Perguntas frequentes</Link></div>
    <div><h3>Vamos conversar?</h3><a href={contact()} target="_blank" rel="noreferrer"><FaWhatsapp /> (91) 98316-9340</a><a href="https://www.instagram.com/ninatrajes" target="_blank" rel="noreferrer"><FiInstagram /> @ninatrajes</a><a href="https://www.google.com/maps/search/?api=1&query=Rua+dos+Tamoios+1235+Batista+Campos+Belém+PA" target="_blank" rel="noreferrer"><FiMapPin /> Rua dos Tamoios, 1235 · Belém/PA</a></div></div>
    <div className="nina-footer-bottom"><span>© {new Date().getFullYear()} Nina Trajes. Todos os direitos reservados.</span><Link href="/politica-de-cookies">Política de cookies</Link></div>
  </footer>;
}
