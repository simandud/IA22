import { Response } from 'express';
import { PrismaClient, IndustryCategory } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { addStartupGenerationJob, startupGenerationQueue } from '../services/queue.service';
import { paginate, calculatePagination } from '../utils/helpers';
import { StartupInput } from '../services/ai-generator.service';

const prisma = new PrismaClient();

export const createStartup = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const {
    industry,
    problemStatement,
    solution,
    targetMarket,
    goals,
    userInterests,
    budget
  } = req.body;

  const startup = await prisma.startup.create({
    data: {
      userId,
      industry: industry as IndustryCategory,
      problemStatement,
      solution,
      targetMarket,
      goals,
      userInterests: userInterests || [],
      budget,
      name: 'Untitled Startup',
      status: 'DRAFT'
    },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          email: true
        }
      }
    }
  });

  // Log activity
  await prisma.activityLog.create({
    data: {
      userId,
      action: 'created_startup',
      entity: 'startup',
      entityId: startup.id,
      metadata: { industry, status: 'DRAFT' }
    }
  });

  res.status(201).json({
    success: true,
    message: 'Startup created successfully',
    data: { startup }
  });
});

export const getStartups = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { page = 1, limit = 10, status, industry, search } = req.query;

  const { skip, take } = paginate(Number(page), Number(limit));

  const where: any = { userId };

  if (status) {
    where.status = status;
  }

  if (industry) {
    where.industry = industry;
  }

  if (search) {
    where.OR = [
      { name: { contains: search as string, mode: 'insensitive' } },
      { tagline: { contains: search as string, mode: 'insensitive' } },
      { description: { contains: search as string, mode: 'insensitive' } }
    ];
  }

  const [startups, total] = await Promise.all([
    prisma.startup.findMany({
      where,
      skip,
      take,
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: {
          select: {
            favorites: true,
            comments: true,
            documents: true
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

export const getStartup = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const startup = await prisma.startup.findFirst({
    where: {
      id,
      OR: [
        { userId },
        { isPublic: true },
        {
          team: {
            some: { userId }
          }
        }
      ]
    },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          email: true,
          avatar: true
        }
      },
      documents: true,
      team: {
        include: {
          user: {
            select: {
              id: true,
              username: true,
              email: true,
              avatar: true
            }
          }
        }
      },
      _count: {
        select: {
          favorites: true,
          comments: true
        }
      }
    }
  });

  if (!startup) {
    throw new AppError('Startup not found', 404);
  }

  // Increment views if public and not owner
  if (startup.isPublic && startup.userId !== userId) {
    await prisma.startup.update({
      where: { id },
      data: { views: { increment: 1 } }
    });
  }

  res.json({
    success: true,
    data: { startup }
  });
});

export const updateStartup = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;
  const updateData = req.body;

  // Check ownership
  const startup = await prisma.startup.findFirst({
    where: {
      id,
      OR: [
        { userId },
        {
          team: {
            some: {
              userId,
              role: { in: ['Owner', 'Editor'] }
            }
          }
        }
      ]
    }
  });

  if (!startup) {
    throw new AppError('Startup not found or access denied', 404);
  }

  // Create version snapshot for PRO/ENTERPRISE users
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (user && ['PRO', 'ENTERPRISE'].includes(user.subscriptionTier)) {
    const versionCount = await prisma.startupVersion.count({
      where: { startupId: id }
    });

    await prisma.startupVersion.create({
      data: {
        startupId: id,
        versionNumber: versionCount + 1,
        data: startup as any
      }
    });
  }

  const updatedStartup = await prisma.startup.update({
    where: { id },
    data: updateData
  });

  // Log activity
  await prisma.activityLog.create({
    data: {
      userId,
      action: 'updated_startup',
      entity: 'startup',
      entityId: id,
      metadata: { fields: Object.keys(updateData) }
    }
  });

  res.json({
    success: true,
    message: 'Startup updated successfully',
    data: { startup: updatedStartup }
  });
});

export const deleteStartup = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const startup = await prisma.startup.findFirst({
    where: {
      id,
      userId
    }
  });

  if (!startup) {
    throw new AppError('Startup not found or access denied', 404);
  }

  await prisma.startup.delete({
    where: { id }
  });

  // Log activity
  await prisma.activityLog.create({
    data: {
      userId,
      action: 'deleted_startup',
      entity: 'startup',
      entityId: id,
      metadata: { name: startup.name }
    }
  });

  res.json({
    success: true,
    message: 'Startup deleted successfully'
  });
});

export const generateStartup = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const startup = await prisma.startup.findFirst({
    where: {
      id,
      userId
    }
  });

  if (!startup) {
    throw new AppError('Startup not found', 404);
  }

  if (startup.status === 'GENERATING') {
    throw new AppError('Startup generation already in progress', 400);
  }

  // Prepare input for AI generation
  const input: StartupInput = {
    industry: startup.industry,
    targetMarket: startup.targetMarket,
    problemStatement: startup.problemStatement,
    solution: startup.solution,
    userInterests: startup.userInterests,
    budget: startup.budget || undefined,
    goals: startup.goals
  };

  // Add to queue
  const job = await addStartupGenerationJob(id, userId, input);

  // Log activity
  await prisma.activityLog.create({
    data: {
      userId,
      action: 'started_generation',
      entity: 'startup',
      entityId: id,
      metadata: { jobId: job.id }
    }
  });

  res.json({
    success: true,
    message: 'Startup generation started',
    data: {
      jobId: job.id,
      startupId: id
    }
  });
});

export const getStartupStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const startup = await prisma.startup.findFirst({
    where: {
      id,
      userId
    },
    select: {
      status: true,
      name: true,
      updatedAt: true
    }
  });

  if (!startup) {
    throw new AppError('Startup not found', 404);
  }

  // Try to find the job in queue
  const jobs = await startupGenerationQueue.getJobs(['active', 'waiting', 'delayed']);
  const job = jobs.find(j => j.data.startupId === id);

  let progress = 0;
  let jobStatus = 'unknown';

  if (job) {
    progress = await job.progress();
    jobStatus = await job.getState();
  }

  res.json({
    success: true,
    data: {
      startup,
      generation: {
        status: jobStatus,
        progress
      }
    }
  });
});

export const publishStartup = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;
  const { isPublic } = req.body;

  const startup = await prisma.startup.findFirst({
    where: {
      id,
      userId
    }
  });

  if (!startup) {
    throw new AppError('Startup not found', 404);
  }

  if (startup.status !== 'COMPLETED') {
    throw new AppError('Can only publish completed startups', 400);
  }

  const updatedStartup = await prisma.startup.update({
    where: { id },
    data: {
      isPublic,
      publishedAt: isPublic ? new Date() : null
    }
  });

  res.json({
    success: true,
    message: `Startup ${isPublic ? 'published' : 'unpublished'} successfully`,
    data: { startup: updatedStartup }
  });
});

export const duplicateStartup = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const original = await prisma.startup.findFirst({
    where: {
      id,
      userId
    }
  });

  if (!original) {
    throw new AppError('Startup not found', 404);
  }

  const { id: _, createdAt: __, updatedAt: ___, publishedAt: ____, ...data } = original as any;

  const duplicate = await prisma.startup.create({
    data: {
      ...data,
      userId,
      name: `${original.name} (Copy)`,
      isPublic: false,
      status: 'DRAFT'
    }
  });

  res.status(201).json({
    success: true,
    message: 'Startup duplicated successfully',
    data: { startup: duplicate }
  });
});

export const getStartupVersions = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const startup = await prisma.startup.findFirst({
    where: {
      id,
      userId
    }
  });

  if (!startup) {
    throw new AppError('Startup not found', 404);
  }

  const versions = await prisma.startupVersion.findMany({
    where: { startupId: id },
    orderBy: { versionNumber: 'desc' }
  });

  res.json({
    success: true,
    data: { versions }
  });
});

export const restoreVersion = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id, versionNumber } = req.params;
  const userId = req.user!.id;

  const startup = await prisma.startup.findFirst({
    where: {
      id,
      userId
    }
  });

  if (!startup) {
    throw new AppError('Startup not found', 404);
  }

  const version = await prisma.startupVersion.findUnique({
    where: {
      startupId_versionNumber: {
        startupId: id,
        versionNumber: parseInt(versionNumber)
      }
    }
  });

  if (!version) {
    throw new AppError('Version not found', 404);
  }

  const restoredStartup = await prisma.startup.update({
    where: { id },
    data: version.data as any
  });

  res.json({
    success: true,
    message: 'Version restored successfully',
    data: { startup: restoredStartup }
  });
});

export const exportStartup = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { format } = req.query;
  const userId = req.user!.id;

  const startup = await prisma.startup.findFirst({
    where: {
      id,
      userId
    }
  });

  if (!startup) {
    throw new AppError('Startup not found', 404);
  }

  if (format === 'json') {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${startup.name}.json"`);
    return res.json(startup);
  }

  // PDF and ZIP exports would be handled by document service
  res.json({
    success: true,
    message: 'Export initiated',
    data: {
      format,
      status: 'processing'
    }
  });
});
