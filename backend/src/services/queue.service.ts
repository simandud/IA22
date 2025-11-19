import Bull, { Queue, Job } from 'bull';
import { logger } from '../utils/logger';
import { PrismaClient } from '@prisma/client';
import {
  generateBusinessModel,
  generateBrandIdentity,
  generatePitchDeck,
  generateFinancialProjections,
  generateLandingPage,
  generateMVPRoadmap,
  generateMarketingPlan,
  StartupInput
} from './ai-generator.service';
import { sendEmail } from './email.service';

const prisma = new PrismaClient();

// Create queues
export const startupGenerationQueue: Queue = new Bull('startup-generation', {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD || undefined
  }
});

export const emailQueue: Queue = new Bull('email', {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD || undefined
  }
});

export const documentGenerationQueue: Queue = new Bull('document-generation', {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD || undefined
  }
});

// Startup generation processor
startupGenerationQueue.process(async (job: Job) => {
  const { startupId, userId, input } = job.data;

  logger.info(`Processing startup generation for startup ${startupId}`);

  try {
    // Update status to generating
    await prisma.startup.update({
      where: { id: startupId },
      data: { status: 'GENERATING' }
    });

    // Report progress
    job.progress(10);

    // Generate business model
    logger.info('Generating business model...');
    const businessModel = await generateBusinessModel(input);
    await prisma.startup.update({
      where: { id: startupId },
      data: {
        businessModel: businessModel as any,
        valueProposition: businessModel.valueProposition as any,
        revenueStreams: businessModel.revenueStreams as any,
        costStructure: businessModel.costStructure as any
      }
    });
    job.progress(25);

    // Generate brand identity
    logger.info('Generating brand identity...');
    const brandIdentity = await generateBrandIdentity(input, businessModel);
    await prisma.startup.update({
      where: { id: startupId },
      data: {
        branding: brandIdentity as any,
        brandIdentity: brandIdentity as any,
        name: brandIdentity.brandName,
        tagline: brandIdentity.tagline
      }
    });
    job.progress(40);

    // Generate pitch deck
    logger.info('Generating pitch deck...');
    const pitchDeck = await generatePitchDeck(input, businessModel, brandIdentity);
    await prisma.startup.update({
      where: { id: startupId },
      data: { pitchDeck: pitchDeck as any }
    });
    job.progress(55);

    // Generate financial projections
    logger.info('Generating financial projections...');
    const financials = await generateFinancialProjections(input, businessModel);
    await prisma.startup.update({
      where: { id: startupId },
      data: {
        financials: financials as any,
        fundingNeeds: financials.fundingRequirements as any,
        breakEvenAnalysis: financials.breakEvenAnalysis as any
      }
    });
    job.progress(70);

    // Generate landing page
    logger.info('Generating landing page...');
    const landingPage = await generateLandingPage(input, businessModel, brandIdentity);
    await prisma.startup.update({
      where: { id: startupId },
      data: { landingPage: landingPage as any }
    });
    job.progress(80);

    // Generate MVP roadmap
    logger.info('Generating MVP roadmap...');
    const mvpRoadmap = await generateMVPRoadmap(input, businessModel);
    await prisma.startup.update({
      where: { id: startupId },
      data: {
        mvpRoadmap: mvpRoadmap as any,
        technicalStack: mvpRoadmap.technicalStack.frontend.concat(
          mvpRoadmap.technicalStack.backend
        ),
        developmentPhases: mvpRoadmap.phases as any
      }
    });
    job.progress(90);

    // Generate marketing plan
    logger.info('Generating marketing plan...');
    const marketingPlan = await generateMarketingPlan(input, businessModel, brandIdentity);
    await prisma.startup.update({
      where: { id: startupId },
      data: {
        marketingPlan: marketingPlan as any,
        targetAudience: marketingPlan.targetAudience as any,
        competitorAnalysis: marketingPlan.competitorAnalysis as any,
        goToMarketStrategy: marketingPlan.goToMarketStrategy as any
      }
    });
    job.progress(95);

    // Update status to completed
    await prisma.startup.update({
      where: { id: startupId },
      data: {
        status: 'COMPLETED',
        publishedAt: new Date()
      }
    });

    // Send completion email
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, firstName: true, username: true }
    });

    if (user) {
      await emailQueue.add({
        to: user.email,
        subject: 'Your Startup Package is Ready! 🚀',
        template: 'startup-generated',
        data: {
          name: user.firstName || user.username,
          startupName: brandIdentity.brandName,
          startupLink: `${process.env.APP_URL}/startups/${startupId}`
        }
      });
    }

    job.progress(100);
    logger.info(`Startup generation completed for ${startupId}`);

    return { success: true, startupId };
  } catch (error) {
    logger.error(`Startup generation failed for ${startupId}:`, error);

    await prisma.startup.update({
      where: { id: startupId },
      data: { status: 'DRAFT' }
    });

    throw error;
  }
});

// Email processor
emailQueue.process(async (job: Job) => {
  const { to, subject, template, data, attachments } = job.data;

  try {
    await sendEmail({ to, subject, template, data, attachments });
    return { success: true };
  } catch (error) {
    logger.error('Email sending failed:', error);
    throw error;
  }
});

// Document generation processor
documentGenerationQueue.process(async (job: Job) => {
  const { startupId, documentType } = job.data;

  logger.info(`Generating ${documentType} for startup ${startupId}`);

  try {
    // Document generation logic will be implemented in document service
    return { success: true };
  } catch (error) {
    logger.error(`Document generation failed:`, error);
    throw error;
  }
});

// Event listeners
startupGenerationQueue.on('completed', (job: Job, result: any) => {
  logger.info(`Job ${job.id} completed:`, result);
});

startupGenerationQueue.on('failed', (job: Job, err: Error) => {
  logger.error(`Job ${job.id} failed:`, err);
});

emailQueue.on('completed', (job: Job) => {
  logger.info(`Email job ${job.id} completed`);
});

emailQueue.on('failed', (job: Job, err: Error) => {
  logger.error(`Email job ${job.id} failed:`, err);
});

export const initializeQueueProcessors = async (): Promise<void> => {
  logger.info('Queue processors initialized');
};

export const addStartupGenerationJob = async (
  startupId: string,
  userId: string,
  input: StartupInput
): Promise<Job> => {
  return startupGenerationQueue.add(
    { startupId, userId, input },
    {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000
      },
      timeout: 600000 // 10 minutes
    }
  );
};
