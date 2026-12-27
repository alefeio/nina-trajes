import type { GetServerSideProps } from 'next';

// Preserve old links from the former catalog with the new dress detail.
export const getServerSideProps: GetServerSideProps = async ({params}) => {
 const {destinoId,pacoteSlug}=params as {destinoId:string;pacoteSlug:string};
 return {redirect:{destination:'/vestidos/'+encodeURIComponent(destinoId)+'/'+encodeURIComponent(pacoteSlug),permanent:false}};
};
export default function LegacyDress(){return null;}
