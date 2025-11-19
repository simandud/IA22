import cron from 'node-cron';
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';
import { sendEmail } from './email.service';

const prisma = new PrismaClient();

export const initializeCronJobs = () => {
  // Clean up expired tokens daily at midnight
  cron.schedule('0 0 * * *', async () => {
    logger.info('Running daily cleanup job...');

    try {
      const result = await prisma.user.updateMany({
        where: {
          resetPasswordExpires: {
            lt: new Date()
          }
        },
        data: {
          resetPasswordToken: null,
          resetPasswordExpires: null
        }
      });

      logger.info(`Cleaned up ${result.count} expired reset tokens`);
    } catch (error) {
      logger.error('Cleanup job failed:', error);
    }
  });

  // Send trial ending reminders
  cron.schedule('0 10 * * *', async () => {
    logger.info('Checking for trial endings...');

    try {
      const threeDaysFromNow = new Date();
      threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

      const users = await prisma.user.findMany({
        where: {
          subscriptionTier: 'FREE',
          trialEndsAt: {
            gte: new Date(),
            lte: threeDaysFromNow
          }
        }
      });

      for (const user of users) {
        await sendEmail({
          to: user.email,
          subject: 'Your trial is ending soon',
          template: 'trial-ending',
          data: {
            name: user.firstName || user.username,
            daysRemaining: Math.ceil(
              (user.trialEndsAt!.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
            )
          }
        });
      }

      logger.info(`Sent trial reminders to ${users.length} users`);
    } catch (error) {
      logger.error('Trial reminder job failed:', error);
    }
  });

  // Update analytics daily
  cron.schedule('0 1 * * *', async () => {
    logger.info('Updating analytics...');

    try {
      const totalUsers = await prisma.user.count();
      const totalStartups = await prisma.startup.count();
      const activeSubscriptions = await prisma.user.count({
        where: {
          subscriptionStatus: 'ACTIVE'
        }
      });

      await prisma.systemSettings.upsert({
        where: { key: 'daily_stats' },
        update: {
          value: {
            date: new Date().toISOString(),
            totalUsers,
            totalStartups,
            activeSubscriptions
          }
        },
        create: {
          key: 'daily_stats',
          value: {
            date: new Date().toISOString(),
            totalUsers,
            totalStartups,
            activeSubscriptions
          },
          description: 'Daily platform statistics'
        }
      });

      logger.info('Analytics updated successfully');
    } catch (error) {
      logger.error('Analytics update job failed:', error);
    }
  });

  // Clean up old activity logs (keep last 90 days)
  cron.schedule('0 2 * * 0', async () => {
    logger.info('Cleaning up old activity logs...');

    try {
      const ninetyDaysAgo = new Date();
      ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

      const result = await prisma.activityLog.deleteMany({
        where: {
          createdAt: {
            lt: ninetyDaysAgo
          }
        }
      });

      logger.info(`Deleted ${result.count} old activity logs`);
    } catch (error) {
      logger.error('Activity log cleanup failed:', error);
    }
  });

  logger.info('Cron jobs initialized');
};
