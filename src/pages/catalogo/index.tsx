import { PrismaClient } from '@prisma/client';
import { GetServerSideProps } from 'next';
import Head from 'next/head';
import { Analytics } from '@vercel/analytics/next';
import type { Destino, MenuItem } from '../../types';
import NinaGallery from '../../components/NinaGallery';
import { updateLegacyCollections } from '../../utils/nina-positioning';
import { NinaNav, NinaFooter } from '../../components/NinaStorefront';

const prisma=new PrismaClient();
interface CatalogProps { destinos: Destino[]; menu: MenuItem | null; }
export const getServerSideProps: GetServerSideProps<CatalogProps> = async () => {
  try {
    const [destinos,menu] = await Promise.all([
      prisma.destino.findMany({where:{deletedAt:null},orderBy:{order:'asc'},include:{pacotes:{where:{deletedAt:null},orderBy:[{like:'desc'},{view:'desc'}],include:{fotos:true,dates:true}}}}),
      prisma.menu.findFirst(),
    ]);
    return {props:JSON.parse(JSON.stringify({destinos:updateLegacyCollections(destinos),menu}))};
  } catch(e) {console.error('Falha ao carregar catálogo',e);return{props:{destinos:[],menu:null}};}
  finally {await prisma.$disconnect();}
};
export default function Catalogo({destinos,menu}:CatalogProps){
 return <><Head><title>Catálogo de vestidos | Nina Trajes — Belém</title><meta name="description" content="Explore vestidos de festa, salve favoritos, veja os detalhes e agende sua prova em Belém."/><link rel="canonical" href="https://ninatrajes.com.br/catalogo"/><meta property="og:title" content="Coleção Nina Trajes"/><meta property="og:description" content="Escolha o vestido perfeito para sua ocasião especial."/><meta property="og:image" content="https://ninatrajes.com.br/images/banner/noiva-editorial.webp"/></Head><div className="nina-site"><NinaNav menu={menu}/><main id="conteudo" className="nina-inner-page"><NinaGallery destinos={destinos}/></main><NinaFooter/><Analytics/></div></>;
}
