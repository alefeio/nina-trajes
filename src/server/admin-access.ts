import type { GetServerSideProps, GetServerSidePropsContext, NextApiHandler, NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth';
import prisma from '../../lib/prisma';
import { authOptions } from '../pages/api/auth/[...nextauth]';
import { adminRequestOriginAllowed } from './admin-access-policy';

type Access = 'allowed' | 'anonymous' | 'forbidden' | 'unavailable';
type Request = NextApiRequest | GetServerSidePropsContext['req'];
type Response = NextApiResponse | GetServerSidePropsContext['res'];

/** Verify the signed NextAuth session, then read the current role from the DB.
 * Never authorize from request body or stale JWT role alone. */
async function currentAdminAccess(req: Request, res: Response): Promise<Access> {
    if (!process.env.NEXTAUTH_SECRET) return 'unavailable';
    try {
        const session = await getServerSession(req, res, authOptions);
        const userId = session?.user?.id;
        if (!session || typeof userId !== 'string' || !userId) return 'anonymous';
        const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
        return user?.role === 'ADMIN' ? 'allowed' : 'forbidden';
    } catch {
        // Do not disclose credentials, query payloads or operational details.
        return 'unavailable';
    }
}

type Methods = { methods: readonly string[]; publicMethods?: readonly string[] };

/** The handler (including body-dependent operations, DB and uploads) is never
 * entered without authorization, except explicitly permitted public reads. */
export function protectAdminApi(handler: NextApiHandler, { methods, publicMethods = [] }: Methods): NextApiHandler {
    return async (req, res) => {
        const method = req.method ?? '';
        if (!methods.includes(method)) {
            res.setHeader('Allow', [...methods]);
            return res.status(405).json({ message: 'Método não permitido.' });
        }
        if (publicMethods.includes(method) && method === 'GET') return handler(req, res);

        res.setHeader('Cache-Control', 'private, no-store');
        if (!adminRequestOriginAllowed(method, req.headers.origin, req.headers['sec-fetch-site'])) {
            return res.status(403).json({ message: 'Origem não permitida.' });
        }
        const access = await currentAdminAccess(req, res);
        if (access === 'anonymous') return res.status(401).json({ message: 'Acesso não autorizado.' });
        if (access === 'forbidden') return res.status(403).json({ message: 'Acesso restrito à administração.' });
        if (access === 'unavailable') return res.status(503).json({ message: 'Não foi possível verificar o acesso. Tente novamente.' });
        return handler(req, res);
    };
}

/** Page SSR also checks the authoritative role, including stale admin JWTs and
 * Next.js data navigation. Middleware is only the first gate. */
export function withAdminPage<P extends Record<string, any>>(loader: GetServerSideProps<P>): GetServerSideProps<P> {
    return async context => {
        context.res.setHeader('Cache-Control', 'private, no-store');
        const access = await currentAdminAccess(context.req, context.res);
        if (access !== 'allowed') {
            return { redirect: { destination: access === 'anonymous' ? '/auth/signin' : '/403', permanent: false } };
        }
        return loader(context);
    };
}

export const adminPageGuard = withAdminPage(async () => ({ props: {} }));
