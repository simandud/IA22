import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import Stripe from 'stripe';
import { logger } from '../utils/logger';
import { sendEmail } from '../services/email.service';

const prisma = new PrismaClient();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16'
});

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export const handleStripeWebhook = async (req: Request, res: Response) => {
  const sig = req.headers['stripe-signature'] as string;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err: any) {
    logger.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutSessionCompleted(event.data.object as Stripe.Checkout.Session);
        break;

      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(event.data.object as Stripe.Subscription);
        break;

      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
        break;

      case 'payment_intent.succeeded':
        await handlePaymentSucceeded(event.data.object as Stripe.PaymentIntent);
        break;

      case 'payment_intent.payment_failed':
        await handlePaymentFailed(event.data.object as Stripe.PaymentIntent);
        break;

      default:
        logger.info(`Unhandled event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    logger.error('Webhook handler error:', error);
    res.status(500).json({ error: 'Webhook handler failed' });
  }
};

async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
  const userId = session.metadata?.userId;
  const tier = session.metadata?.tier;

  if (!userId || !tier) {
    logger.error('Missing metadata in checkout session');
    return;
  }

  const subscription = await stripe.subscriptions.retrieve(
    session.subscription as string
  );

  await prisma.user.update({
    where: { id: userId },
    data: {
      subscriptionTier: tier as any,
      subscriptionStatus: 'ACTIVE',
      subscriptionId: subscription.id,
      subscriptionEndsAt: new Date(subscription.current_period_end * 1000)
    }
  });

  // Send confirmation email
  const user = await prisma.user.findUnique({
    where: { id: userId }
  });

  if (user) {
    const features = getFeaturesByTier(tier);

    await sendEmail({
      to: user.email,
      subject: 'Welcome to ' + tier + ' Plan!',
      template: 'subscription-success',
      data: {
        name: user.firstName || user.username,
        tier,
        features,
        dashboardLink: `${process.env.APP_URL}/dashboard`
      }
    });
  }

  logger.info(`Subscription activated for user ${userId}: ${tier}`);
}

async function handleSubscriptionUpdated(subscription: Stripe.Subscription) {
  const user = await prisma.user.findUnique({
    where: { subscriptionId: subscription.id }
  });

  if (!user) {
    logger.error('User not found for subscription:', subscription.id);
    return;
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      subscriptionStatus: subscription.status.toUpperCase() as any,
      subscriptionEndsAt: new Date(subscription.current_period_end * 1000)
    }
  });

  logger.info(`Subscription updated for user ${user.id}`);
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const user = await prisma.user.findUnique({
    where: { subscriptionId: subscription.id }
  });

  if (!user) {
    logger.error('User not found for subscription:', subscription.id);
    return;
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      subscriptionTier: 'FREE',
      subscriptionStatus: null,
      subscriptionId: null,
      subscriptionEndsAt: null
    }
  });

  logger.info(`Subscription deleted for user ${user.id}`);
}

async function handlePaymentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  const templateId = paymentIntent.metadata?.templateId;
  const userId = paymentIntent.metadata?.userId;

  if (!templateId || !userId) {
    return;
  }

  // Update purchase status
  await prisma.purchase.updateMany({
    where: {
      stripePaymentId: paymentIntent.id
    },
    data: {
      status: 'COMPLETED'
    }
  });

  // Increment download count
  await prisma.template.update({
    where: { id: templateId },
    data: {
      downloads: { increment: 1 }
    }
  });

  logger.info(`Payment succeeded for user ${userId}, template ${templateId}`);
}

async function handlePaymentFailed(paymentIntent: Stripe.PaymentIntent) {
  await prisma.purchase.updateMany({
    where: {
      stripePaymentId: paymentIntent.id
    },
    data: {
      status: 'FAILED'
    }
  });

  logger.info(`Payment failed for payment intent ${paymentIntent.id}`);
}

function getFeaturesByTier(tier: string): string[] {
  const features: Record<string, string[]> = {
    BASIC: [
      'Generate up to 5 startups per month',
      'Basic business model templates',
      'Financial projections (1 year)',
      'Landing page generator',
      'Email support'
    ],
    PRO: [
      'Unlimited startup generation',
      'Advanced AI models',
      'Financial projections (3 years)',
      'Version history',
      'Export to PDF/DOCX',
      'Priority support',
      'Access to premium templates'
    ],
    ENTERPRISE: [
      'Everything in Pro',
      'Team collaboration',
      'Custom branding',
      'API access',
      'Dedicated account manager',
      'Custom integrations',
      'Advanced analytics'
    ]
  };

  return features[tier] || [];
}
