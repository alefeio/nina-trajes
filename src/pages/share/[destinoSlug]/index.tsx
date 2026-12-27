import type { GetServerSideProps } from 'next';
export const getServerSideProps: GetServerSideProps = async ({params}) => {
 return {redirect:{destination:'/catalogo?colecao='+encodeURIComponent(String(params?.destinoSlug||'')),permanent:false}};
};
export default function LegacyCollectionShare(){return null;}
