/**
 * Nina Trajes: the public storefront serves Belém only; delivery is not the
 * positioning of the brand. Older CMS records are corrected at the read
 * boundary without rewriting product IDs, photographs, stock or other data.
 * Newly edited copy is left intact when it no longer contains the old scope.
 */
const legacyService = /\bbarcarena\b|\bdelivery\b|\bem (?:casa|domic[ií]lio|sua resid[eê]ncia)\b|\bna sua resid[eê]ncia\b|\bat[eé] sua casa\b|\bsem sair de casa\b/i;
const replacement = 'Consulte a disponibilidade para aluguel em Belém.';

export function hasLegacyServiceCopy(value: string): boolean {
    return legacyService.test(value);
}

const currentFaqs: Record<string, {pergunta: string; resposta: string}> = {
    cmh10y05o0004k0045rtfb0q1: {
        pergunta: 'Onde a Nina Trajes atende?',
        resposta: 'Atendemos em Belém, no Pará. Consulte nossa localização e converse com a equipe pelo WhatsApp para agendar sua prova.',
    },
    cmh10xt4x0003k004tqakqi0s: {
        pergunta: 'Como faço para experimentar os vestidos de festa?',
        resposta: 'Explore nossa coleção, salve seus favoritos e entre em contato pelo WhatsApp para consultar os tamanhos e combinar sua prova.',
    },
    cmh10x8sn0000k004zg7bbxzx: {
        pergunta: 'Como funciona o aluguel de vestidos da Nina Trajes?',
        resposta: 'Escolha os modelos que mais combinam com sua ocasião, informe a data do evento e converse com a equipe para consultar disponibilidade, agendar a prova e combinar a reserva.',
    },
    cmh10ycys0006k00422mzpmy9: {
        pergunta: 'Preciso de agendamento para alugar ou experimentar um vestido?',
        resposta: 'Sim. Entre em contato pelo WhatsApp com antecedência para consultar a disponibilidade dos modelos, valores e agendar sua prova.',
    },
    cmh10xfgk0001k004p4kggzon: {
        pergunta: 'Com quanto tempo de antecedência devo consultar um vestido?',
        resposta: 'Recomendamos consultar os modelos assim que souber a data do evento. A disponibilidade varia conforme o modelo e o período, então fale com nossa equipe para planejar sua prova.',
    },
    cmh10yw2g0009k004pt1jcnme: {
        pergunta: 'Quais são os passos após a escolha e o aluguel do vestido?',
        resposta: 'Após escolher seu vestido, combine com nossa equipe a reserva, eventuais ajustes, as condições de retirada e a devolução após o evento.',
    },
};

export function updateLegacyFaq<T extends {id: string; pergunta: string; resposta: string}>(faq: T): T {
    const revised = currentFaqs[faq.id];
    return revised && (hasLegacyServiceCopy(faq.pergunta) || hasLegacyServiceCopy(faq.resposta) || /servi[cç]o de experimenta[cç][aã]o/i.test(faq.resposta))
        ? {...faq, ...revised}
        : faq;
}

export function publicFaqs<T extends {id: string; pergunta: string; resposta: string}>(faqs: T[]): T[] {
    return faqs.map(updateLegacyFaq).filter(faq => !hasLegacyServiceCopy(faq.pergunta) && !hasLegacyServiceCopy(faq.resposta));
}

function reviseLegacyDescription(text: string): string {
    if (!hasLegacyServiceCopy(text)) return text;
    // Replace only obsolete service paragraphs, preserving the design, fabric,
    // fit, colour and other rich-text details of each model.
    const updated = text.replace(/<p(?:\s[^>]*)?>[\s\S]*?<\/p>/gi, paragraph =>
        hasLegacyServiceCopy(paragraph.replace(/<[^>]*>/g, ' ')) ? '<p>' + replacement + '</p>' : paragraph);
    if (!hasLegacyServiceCopy(updated)) return updated;
    // Plain-text legacy records may contain a separate availability sentence.
    return updated.split(/(?<=[.!?])\s+|\n/).map(part =>
        hasLegacyServiceCopy(part) ? replacement : part).join(' ');
}

export function updateLegacyDress<T extends {description: unknown}>(dress: T): T {
    const value = dress.description;
    if (typeof value === 'string') return {...dress, description: reviseLegacyDescription(value)};
    if (value && typeof value === 'object' && 'html' in value && typeof value.html === 'string') {
        return {...dress, description: {...value, html: reviseLegacyDescription(value.html)}};
    }
    return dress;
}

export function updateLegacyCollections<T extends {pacotes: {description: unknown}[]}>(collections: T[]): T[] {
    return collections.map(collection => ({...collection, pacotes: collection.pacotes.map(updateLegacyDress)}));
}
