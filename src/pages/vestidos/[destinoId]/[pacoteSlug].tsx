import { GetStaticProps, GetStaticPaths } from 'next';
import { NinaNav, NinaFooter } from '../../../components/NinaStorefront';
import { NinaDressDetail } from '../../../components/NinaGallery';
import { updateLegacyDress } from '../../../utils/nina-positioning';
import { FiChevronLeft } from 'react-icons/fi';
import Head from 'next/head';

import { useRouter } from 'next/router';

import { useEffect } from 'react';
import { PrismaClient } from '@prisma/client';
import { Pacote } from '../../../types';

import Link from 'next/link';



const prisma = new PrismaClient();

interface PacotePageProps {
    pacote: Pacote;
    menu: any | null;
    collectionSlug: string;
}

const isImage = (url: string) => {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];
    return imageExtensions.some(ext => url.toLowerCase().endsWith(ext));
};

export default function PacotePage({ pacote, menu, collectionSlug }: PacotePageProps) {
    const router = useRouter();
    const baseUrl = 'https://ninatrajes.com.br';
    const shareUrl = pacote ? `${baseUrl}/vestidos/${encodeURIComponent(collectionSlug || pacote.destinoId)}/${encodeURIComponent(pacote.slug)}` : baseUrl;
    useEffect(() => {
        if (!pacote?.id) return;
        void fetch('/api/stats/item-view', {method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({pacoteId:pacote.id})}).catch(()=>{});
    }, [pacote?.id]);
    if (router.isFallback || !pacote) return <div>Carregando...</div>;
    // --- METATAGS SEO COMPLETO (Nina Trajes) ---
    const companyName = "Nina Trajes";
    const metaDescription = pacote.subtitle
        ? pacote.subtitle
        : `Alugue o vestido ${pacote.title} com a ${companyName}. Perfeito para sua festa ou formatura.`;

    const keywords = `${pacote.title}, vestido de festa, aluguel de vestido, ${pacote.subtitle || ''}, ${companyName}, vestidos Belém, ${pacote.slug}`
        .split(',')
        .map(keyword => keyword.trim())
        .filter(keyword => keyword.length > 0)
        .join(', ');

    const ogImageUrl = pacote.fotos[0]?.url || `${baseUrl}/images/default-dress.jpg`;
    const isOgImageVideo = pacote.fotos[0] ? !isImage(pacote.fotos[0].url) : false;
    // --- FIM METATAGS SEO COMPLETO ---

    return (
        <>
            <Head>
                <title>{pacote.title} | {companyName}: Aluguel de Vestidos de Festa</title>
                <meta name="description" content={metaDescription} />
                <meta name="keywords" content={keywords} />
                <link rel="canonical" href={shareUrl} />
                <meta name="robots" content="index, follow" />
                <meta property="og:locale" content="pt_BR" />
                <meta property="og:site_name" content={companyName} />
                <meta property="og:title" content={pacote.title} />
                <meta property="og:description" content={metaDescription} />
                <meta property="og:url" content={shareUrl} />
                <meta property="og:type" content="article" />

                {isOgImageVideo ? (
                    <>
                        <meta property="og:image" content={ogImageUrl.replace(/\.(mp4|mov|avi|webm)$/i, '.jpg')} />
                        <meta property="og:video" content={ogImageUrl} />
                        <meta property="og:video:type" content="video/mp4" />
                    </>
                ) : (
                    <meta property="og:image" content={ogImageUrl} />
                )}
                <meta property="og:image:width" content="1200" />
                <meta property="og:image:height" content="630" />
                <meta name="twitter:card" content="summary_large_image" />
                <meta name="twitter:title" content={pacote.title} />
                <meta name="twitter:description" content={metaDescription} />
                <meta name="twitter:image" content={ogImageUrl} />

                <script type="application/ld+json" dangerouslySetInnerHTML={{
                    __html: JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "Product",
                        "name": pacote.title,
                        "description": metaDescription,
                        "image": ogImageUrl,
                        "url": shareUrl,
                        "brand": {
                            "@type": "Brand",
                            "name": companyName
                        }
                    })
                }} />
            </Head>

            <div className="nina-site">
                <NinaNav menu={menu} />
                <main id="conteudo" className="nina-product-page">
                    <Link className="nina-product-back" href="/#colecao"><FiChevronLeft/> Voltar à coleção</Link>
                    <NinaDressDetail dress={pacote} url={shareUrl} />
                </main>
                <NinaFooter />
            </div>
        </>
    );
}

// -----------------------------------------------------------------------------
// GET STATIC PATHS
// -----------------------------------------------------------------------------
export const getStaticPaths: GetStaticPaths = async () => {
    return { paths: [], fallback: 'blocking' };
};

// -----------------------------------------------------------------------------
// GET STATIC PROPS (SERIALIZAÇÃO CORRIGIDA)
// -----------------------------------------------------------------------------
export const getStaticProps: GetStaticProps = async ({ params }) => {
    const { pacoteSlug } = params as { destinoId: string; pacoteSlug: string };

    // 1. Busca o Pacote
    const legacyId = pacoteSlug.split('-').at(-1);
    const include = { fotos: true, destino: { select: { slug: true } } } as const;
    const active = { deletedAt: null, destino: { deletedAt: null } };
    const pacote = await prisma.pacote.findFirst({where:{...active,slug:pacoteSlug},include}) ||
        (legacyId ? await prisma.pacote.findFirst({where:{...active,id:legacyId},include}) : null);

    if (!pacote) return { notFound: true };

    // 2. Busca o Menu
    const menuDB = await prisma.menu.findFirst();

    // 3. Serializa o Pacote de forma segura
    const serializedPacote = {
        ...pacote,
        createdAt: pacote.createdAt?.toISOString() || null,
        updatedAt: pacote.updatedAt?.toISOString() || null,

        fotos: pacote.fotos.map(f => ({
            ...f,
            createdAt: f.createdAt.toISOString(),
            updatedAt: f.updatedAt.toISOString(),
        })),
    };

    // 4. Serializa o Menu de forma segura
    const serializedMenu = menuDB ? {
        ...menuDB,
        createdAt: (menuDB as any).createdAt?.toISOString() || null,
        updatedAt: (menuDB as any).updatedAt?.toISOString() || null,
    } : null;

    return {
        props: { pacote: updateLegacyDress(serializedPacote), menu: serializedMenu, collectionSlug: pacote.destino.slug },
        revalidate: 60
    };
};