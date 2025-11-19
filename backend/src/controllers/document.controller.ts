import { Response } from 'express';
import { PrismaClient, DocumentType } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';
import { AppError, asyncHandler } from '../middleware/errorHandler';

const prisma = new PrismaClient();

export const generateDocument = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { startupId, type } = req.query;

  const startup = await prisma.startup.findFirst({
    where: {
      id: startupId as string,
      userId
    }
  });

  if (!startup) {
    throw new AppError('Startup not found', 404);
  }

  if (startup.status !== 'COMPLETED') {
    throw new AppError('Startup must be completed before generating documents', 400);
  }

  // Create document record
  const document = await prisma.document.create({
    data: {
      startupId: startup.id,
      type: type as DocumentType,
      title: `${type} - ${startup.name}`,
      content: {}, // Will be populated by document generation service
      format: 'pdf'
    }
  });

  // In a real implementation, this would queue document generation
  // For now, we'll just return the document record

  res.status(201).json({
    success: true,
    message: 'Document generation started',
    data: { document }
  });
});

export const getDocuments = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { startupId } = req.query;

  const startup = await prisma.startup.findFirst({
    where: {
      id: startupId as string,
      userId
    }
  });

  if (!startup) {
    throw new AppError('Startup not found', 404);
  }

  const documents = await prisma.document.findMany({
    where: { startupId: startup.id },
    orderBy: { createdAt: 'desc' }
  });

  res.json({
    success: true,
    data: { documents }
  });
});

export const downloadDocument = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  const document = await prisma.document.findUnique({
    where: { id },
    include: {
      startup: true
    }
  });

  if (!document) {
    throw new AppError('Document not found', 404);
  }

  if (document.startup.userId !== userId) {
    throw new AppError('Access denied', 403);
  }

  // In a real implementation, this would stream the file from S3 or filesystem
  res.json({
    success: true,
    message: 'Document download link',
    data: {
      document,
      downloadUrl: document.fileUrl || '/downloads/' + id
    }
  });
});
