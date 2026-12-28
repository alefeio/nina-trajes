import { protectAdminApi } from '../../../server/admin-access';
import { NextApiRequest, NextApiResponse } from "next";
import prisma from "../../../../lib/prisma";

async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method === 'GET') {
        try {
            const menuData = await prisma.menu.findUnique({
                where: { id: 1 },
            });
            return res.status(200).json(menuData);
        } catch (error) {
            return res.status(500).json({ message: "Erro ao buscar menu" });
        }
    }

    if (req.method === 'POST') {
      const { logoUrl, links } = req.body;

      try {
        const updatedMenu = await prisma.menu.upsert({
          where: { id: 1 },
          update: { logoUrl, links },
          create: { id: 1, logoUrl, links },
        });
        return res.status(200).json(updatedMenu);
      } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Erro ao salvar o menu" });
      }
    }

    res.setHeader('Allow', ['GET', 'POST']);
    res.status(405).end(`Method ${req.method} Not Allowed`);
}

export default protectAdminApi(handler, { methods: ['GET', 'POST'], publicMethods: ['GET'] });
