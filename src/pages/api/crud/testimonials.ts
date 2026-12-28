import { protectAdminApi } from '../../../server/admin-access';
// src/pages/api/crud/testimonials.ts

import { NextApiRequest, NextApiResponse } from "next";
import prisma from "../../../../lib/prisma";

async function handler(req: NextApiRequest, res: NextApiResponse) {

    // Lógica para obter todos os depoimentos
    if (req.method === 'GET') {
        try {
            const testimonials = await prisma.testimonial.findMany({
                orderBy: {
                    createdAt: 'desc',
                },
            });
            return res.status(200).json(testimonials);
        } catch (error) {
            return res.status(500).json({ message: 'Erro ao buscar depoimentos.' });
        }
    }

    // Lógica para criar um depoimento
    if (req.method === 'POST') {
        const { name, type, content } = req.body;
        if (!name || !type || !content) {
            return res.status(400).json({ message: 'Dados inválidos.' });
        }
        try {
            const newTestimonial = await prisma.testimonial.create({
                data: { name, type, content },
            });
            return res.status(201).json(newTestimonial);
        } catch (error) {
            return res.status(500).json({ message: 'Erro ao criar o depoimento.' });
        }
    }

    // Lógica para atualizar um depoimento
    if (req.method === 'PUT') {
        const { id, name, type, content } = req.body;
        if (!id || !name || !type || !content) {
            return res.status(400).json({ message: 'ID e dados são obrigatórios para a atualização.' });
        }
        try {
            const updatedTestimonial = await prisma.testimonial.update({
                where: { id },
                data: { name, type, content },
            });
            return res.status(200).json(updatedTestimonial);
        } catch (error) {
            return res.status(500).json({ message: 'Erro ao atualizar o depoimento.' });
        }
    }

    // Lógica para deletar um depoimento
    if (req.method === 'DELETE') {
        const { id } = req.query;
        if (!id) {
            return res.status(400).json({ message: 'ID não fornecido.' });
        }
        try {
            await prisma.testimonial.delete({
                where: { id: String(id) },
            });
            return res.status(200).json({ message: 'Depoimento excluído com sucesso.' });
        } catch (error) {
            return res.status(500).json({ message: 'Erro ao excluir o depoimento.' });
        }
    }

    res.setHeader('Allow', ['GET', 'POST', 'PUT', 'DELETE']);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
}

export default protectAdminApi(handler, { methods: ['GET', 'POST', 'PUT', 'DELETE'], publicMethods: [] });
