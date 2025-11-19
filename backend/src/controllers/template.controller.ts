import { Response } from 'express';
import { PrismaClient, TemplateCategory, IndustryCategory } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { paginate, calculatePagination } from '../utils/helpers';

const prisma = new PrismaClient();

export const createTemplate = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const {
    name,
    description,
    category,
    industry,
    content,
    price,
    preview,
    tags
  } = req.body;

  const template = await prisma.template.create({
    data: {
      authorId: userId,
      name,
      description,
      category: category as TemplateCategory,
      industry: industry as IndustryCategory,
      content,
      price: price * 100, // Convert to cents
      preview,
      tags: tags || []
    },
    include: {
      author: {
        select: {
          id: true,
          username: true,
          avatar: true
        }
      }
    }
  });

  res.status(201).json({
    success: true,
    message: 'Template created successfully',
    data: { template }
  });
});

export const getTemplates = asyncHandler(async (req: any, res: Response) => {
  const {
    page = 1,
    limit = 12,
    category,
    industry,
    minPrice,
    maxPrice,
    search,
    featured,
    sort = 'createdAt'
  } = req.query;

  const { skip, take } = paginate(Number(page), Number(limit));

  const where: any = { isApproved: true };

  if (category) {
    where.category = category;
  }

  if (industry) {
    where.industry = industry;
  }

  if (minPrice || maxPrice) {
    where.price = {};
    if (minPrice) where.price.gte = Number(minPrice) * 100;
    if (maxPrice) where.price.lte = Number(maxPrice) * 100;
  }

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
      { tags: { has: search } }
    ];
  }

  if (featured === 'true') {
    where.isFeatured = true;
  }

  const orderBy: any = {};
  if (sort === 'popular') {
    orderBy.downloads = 'desc';
  } else if (sort === 'rating') {
    orderBy.rating = 'desc';
  } else if (sort === 'price') {
    orderBy.price = 'asc';
  } else {
    orderBy.createdAt = 'desc';
  }

  const [templates, total] = await Promise.all([
    prisma.template.findMany({
      where,
      skip,
      take,
      orderBy,
      include: {
        author: {
          select: {
            id: true,
            username: true,
            avatar: true
          }
        },
        _count: {
          select: {
            reviews: true,
            purchases: true
          }
        }
      }
    }),
    prisma.template.count({ where })
  ]);

  const pagination = calculatePagination(total, Number(page), Number(limit));

  res.json({
    success: true,
    data: {
      templates,
      pagination
    }
  });
});

export const getTemplate = asyncHandler(async (req: any, res: Response) => {
  const { id } = req.params;

  const template = await prisma.template.findUnique({
    where: { id },
    include: {
      author: {
        select: {
          id: true,
          username: true,
          avatar: true
        }
      },
      reviews: {
        take: 10,
        orderBy: { createdAt: 'desc' }
      },
      _count: {
        select: {
          reviews: true,
          purchases: true
        }
      }
    }
  });

  if (!template) {
    throw new AppError('Template not found', 404);
  }

  res.json({
    success: true,
    data: { template }
  });
});

export const updateTemplate = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;
  const updateData = req.body;

  const template = await prisma.template.findFirst({
    where: {
      id,
      authorId: userId
    }
  });

  if (!template) {
    throw new AppError('Template not found or access denied', 404);
  }

  if (updateData.price) {
    updateData.price = updateData.price * 100;
  }

  const updatedTemplate = await prisma.template.update({
    where: { id },
    data: updateData
  });

  res.json({
    success: true,
    message: 'Template updated successfully',
    data: { template: updatedTemplate }
  });
});

export const deleteTemplate = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const template = await prisma.template.findFirst({
    where: {
      id,
      authorId: userId
    }
  });

  if (!template) {
    throw new AppError('Template not found or access denied', 404);
  }

  await prisma.template.delete({
    where: { id }
  });

  res.json({
    success: true,
    message: 'Template deleted successfully'
  });
});

export const reviewTemplate = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;
  const { rating, comment } = req.body;

  const template = await prisma.template.findUnique({
    where: { id }
  });

  if (!template) {
    throw new AppError('Template not found', 404);
  }

  // Check if user has purchased the template or if it's free
  if (template.price > 0) {
    const purchase = await prisma.purchase.findFirst({
      where: {
        userId,
        templateId: id,
        status: 'COMPLETED'
      }
    });

    if (!purchase) {
      throw new AppError('You must purchase this template before reviewing', 403);
    }
  }

  const review = await prisma.templateReview.upsert({
    where: {
      templateId_userId: {
        templateId: id,
        userId
      }
    },
    update: {
      rating,
      comment
    },
    create: {
      templateId: id,
      userId,
      rating,
      comment
    }
  });

  // Update template rating
  const allReviews = await prisma.templateReview.findMany({
    where: { templateId: id }
  });

  const avgRating = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;

  await prisma.template.update({
    where: { id },
    data: {
      rating: avgRating,
      reviewCount: allReviews.length
    }
  });

  res.json({
    success: true,
    message: 'Review submitted successfully',
    data: { review }
  });
});

export const getMyTemplates = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { page = 1, limit = 12 } = req.query;

  const { skip, take } = paginate(Number(page), Number(limit));

  const [templates, total] = await Promise.all([
    prisma.template.findMany({
      where: { authorId: userId },
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: {
            reviews: true,
            purchases: true
          }
        }
      }
    }),
    prisma.template.count({ where: { authorId: userId } })
  ]);

  const pagination = calculatePagination(total, Number(page), Number(limit));

  res.json({
    success: true,
    data: {
      templates,
      pagination
    }
  });
});
