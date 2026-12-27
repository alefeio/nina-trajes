import type { GetServerSideProps } from 'next';
export const getServerSideProps: GetServerSideProps = async ({params}) => {
 const {destinoSlug,pacoteSlug}=params as {destinoSlug:string;pacoteSlug:string};
 return {redirect:{destination:'/vestidos/'+encodeURIComponent(destinoSlug)+'/'+encodeURIComponent(pacoteSlug),permanent:false}};
};
export default function LegacyDressShare(){return null;}
