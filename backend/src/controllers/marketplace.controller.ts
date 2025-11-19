import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { asyncHandler } from '../middleware/errorHandler';
import { paginate, calculatePagination } from '../utils/helpers';

const prisma = new PrismaClient();

export const getPublicStartups = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, limit = 12, industry, sort = 'views' } = req.query;

  const { skip, take } = paginate(Number(page), Number(limit));

  const where: any = {
    isPublic: true,
    status: 'COMPLETED'
  };

  if (industry) {
    where.industry = industry;
  }

  const orderBy: any = {};
  if (sort === 'views') {
    orderBy.views = 'desc';
  } else if (sort === 'likes') {
    orderBy.likes = 'desc';
  } else {
    orderBy.publishedAt = 'desc';
  }

  const [startups, total] = await Promise.all([
    prisma.startup.findMany({
      where,
      skip,
      take,
      orderBy,
      select: {
        id: true,
        name: true,
        tagline: true,
        description: true,
        industry: true,
        views: true,
        likes: true,
        publishedAt: true,
        user: {
          select: {
            id: true,
            username: true,
            avatar: true
          }
        }
      }
    }),
    prisma.startup.count({ where })
  ]);

  const pagination = calculatePagination(total, Number(page), Number(limit));

  res.json({
    success: true,
    data: {
      startups,
      pagination
    }
  });
});

export const getFeaturedStartups = asyncHandler(async (req: Request, res: Response) => {
  const startups = await prisma.startup.findMany({
    where: {
      isPublic: true,
      isFeatured: true,
      status: 'COMPLETED'
    },
    take: 10,
    orderBy: { views: 'desc' },
    select: {
      id: true,
      name: true,
      tagline: true,
      description: true,
      industry: true,
      views: true,
      likes: true,
      publishedAt: true,
      user: {
        select: {
          id: true,
          username: true,
          avatar: true
        }
      }
    }
  });

  res.json({
    success: true,
    data: { startups }
  });
});

export const searchMarketplace = asyncHandler(async (req: Request, res: Response) => {
  const { q, page = 1, limit = 12 } = req.query;

  if (!q) {
    return res.json({
      success: true,
      data: {
        startups: [],
        templates: [],
        pagination: { total: 0, page: 1, limit: 12, totalPages: 0 }
      }
    });
  }

  const { skip, take } = paginate(Number(page), Number(limit));

  const searchTerm = q as string;

  const [startups, templates] = await Promise.all([
    prisma.startup.findMany({
      where: {
        isPublic: true,
        status: 'COMPLETED',
        OR: [
          { name: { contains: searchTerm, mode: 'insensitive' } },
          { tagline: { contains: searchTerm, mode: 'insensitive' } },
          { description: { contains: searchTerm, mode: 'insensitive' } }
        ]
      },
      skip,
      take,
      select: {
        id: true,
        name: true,
        tagline: true,
        description: true,
        industry: true,
        views: true,
        likes: true,
        user: {
          select: {
            id: true,
            username: true,
            avatar: true
          }
        }
      }
    }),
    prisma.template.findMany({
      where: {
        isApproved: true,
        OR: [
          { name: { contains: searchTerm, mode: 'insensitive' } },
          { description: { contains: searchTerm, mode: 'insensitive' } },
          { tags: { has: searchTerm } }
        ]
      },
      take: 6,
      select: {
        id: true,
        name: true,
        description: true,
        category: true,
        price: true,
        rating: true,
        downloads: true,
        author: {
          select: {
            id: true,
            username: true,
            avatar: true
          }
        }
      }
    })
  ]);

  res.json({
    success: true,
    data: {
      startups,
      templates
    }
  });
});
