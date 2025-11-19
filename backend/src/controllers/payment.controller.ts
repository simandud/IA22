import { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import Stripe from 'stripe';
import { AuthRequest } from '../middleware/auth';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16'
});

const PRICE_IDS = {
  BASIC: {
    monthly: process.env.STRIPE_BASIC_MONTHLY_PRICE_ID,
    yearly: process.env.STRIPE_BASIC_YEARLY_PRICE_ID
  },
  PRO: {
    monthly: process.env.STRIPE_PRO_MONTHLY_PRICE_ID,
    yearly: process.env.STRIPE_PRO_YEARLY_PRICE_ID
  },
  ENTERPRISE: {
    monthly: process.env.STRIPE_ENTERPRISE_MONTHLY_PRICE_ID,
    yearly: process.env.STRIPE_ENTERPRISE_YEARLY_PRICE_ID
  }
};

export const createCheckoutSession = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const userId = req.user!.id;
    const { tier, interval = 'monthly' } = req.body;

    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    // Create or get Stripe customer
    let customerId = user.stripeCustomerId;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: {
          userId: user.id
        }
      });

      customerId = customer.id;

      await prisma.user.update({
        where: { id: userId },
        data: { stripeCustomerId: customerId }
      });
    }

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [
        {
          price: (PRICE_IDS as any)[tier][interval],
          quantity: 1
        }
      ],
      mode: 'subscription',
      success_url: `${process.env.APP_URL}/dashboard?subscription=success`,
      cancel_url: `${process.env.APP_URL}/pricing?subscription=canceled`,
      metadata: {
        userId,
        tier,
        interval
      }
    });

    res.json({
      success: true,
      data: {
        sessionId: session.id,
        url: session.url
      }
    });
  }
);

export const createPortalSession = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const userId = req.user!.id;

    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user?.stripeCustomerId) {
      throw new AppError('No active subscription found', 404);
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${process.env.APP_URL}/dashboard`
    });

    res.json({
      success: true,
      data: {
        url: session.url
      }
    });
  }
);

export const getSubscriptionInfo = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const userId = req.user!.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        subscriptionTier: true,
        subscriptionStatus: true,
        subscriptionEndsAt: true,
        trialEndsAt: true,
        subscriptionId: true
      }
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    let subscriptionDetails = null;

    if (user.subscriptionId) {
      try {
        const subscription = await stripe.subscriptions.retrieve(user.subscriptionId);
        subscriptionDetails = {
          status: subscription.status,
          currentPeriodEnd: new Date(subscription.current_period_end * 1000),
          cancelAtPeriodEnd: subscription.cancel_at_period_end
        };
      } catch (error) {
        logger.error('Failed to fetch Stripe subscription:', error);
      }
    }

    res.json({
      success: true,
      data: {
        subscription: {
          ...user,
          stripe: subscriptionDetails
        }
      }
    });
  }
);

export const cancelSubscription = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const userId = req.user!.id;

    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user?.subscriptionId) {
      throw new AppError('No active subscription found', 404);
    }

    // Cancel at period end (don't immediately cancel)
    await stripe.subscriptions.update(user.subscriptionId, {
      cancel_at_period_end: true
    });

    await prisma.user.update({
      where: { id: userId },
      data: {
        subscriptionStatus: 'CANCELED'
      }
    });

    res.json({
      success: true,
      message: 'Subscription will be canceled at the end of the billing period'
    });
  }
);

export const purchaseTemplate = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const userId = req.user!.id;
    const { templateId } = req.params;

    const template = await prisma.template.findUnique({
      where: { id: templateId }
    });

    if (!template) {
      throw new AppError('Template not found', 404);
    }

    if (template.price === 0) {
      throw new AppError('This template is free', 400);
    }

    // Check if already purchased
    const existingPurchase = await prisma.purchase.findFirst({
      where: {
        userId,
        templateId,
        status: 'COMPLETED'
      }
    });

    if (existingPurchase) {
      throw new AppError('Template already purchased', 400);
    }

    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    // Create or get Stripe customer
    let customerId = user.stripeCustomerId;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: { userId }
      });

      customerId = customer.id;

      await prisma.user.update({
        where: { id: userId },
        data: { stripeCustomerId: customerId }
      });
    }

    // Create payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: template.price,
      currency: template.currency.toLowerCase(),
      customer: customerId,
      metadata: {
        userId,
        templateId,
        templateName: template.name
      }
    });

    // Create purchase record
    const purchase = await prisma.purchase.create({
      data: {
        userId,
        templateId,
        amount: template.price,
        currency: template.currency,
        status: 'PENDING',
        stripePaymentId: paymentIntent.id
      }
    });

    res.json({
      success: true,
      data: {
        clientSecret: paymentIntent.client_secret,
        purchaseId: purchase.id
      }
    });
  }
);

export const getPurchaseHistory = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const userId = req.user!.id;
    const { page = 1, limit = 10 } = req.query;

    const skip = (Number(page) - 1) * Number(limit);

    const [purchases, total] = await Promise.all([
      prisma.purchase.findMany({
        where: { userId },
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          template: {
            select: {
              id: true,
              name: true,
              category: true
            }
          }
        }
      }),
      prisma.purchase.count({ where: { userId } })
    ]);

    res.json({
      success: true,
      data: {
        purchases,
        pagination: {
          total,
          page: Number(page),
          limit: Number(limit),
          totalPages: Math.ceil(total / Number(limit))
        }
      }
    });
  }
);
