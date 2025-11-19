import sgMail from '@sendgrid/mail';
import { logger } from '../utils/logger';

sgMail.setApiKey(process.env.SENDGRID_API_KEY || '');

interface EmailOptions {
  to: string | string[];
  subject: string;
  template: string;
  data: any;
  attachments?: Array<{
    content: string;
    filename: string;
    type: string;
  }>;
}

const emailTemplates: Record<string, (data: any) => string> = {
  'verify-email': (data) => `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .button { display: inline-block; padding: 12px 24px; background: #4F46E5; color: white; text-decoration: none; border-radius: 5px; }
        .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>Welcome to AutoFounder AI!</h1>
        <p>Hi ${data.name},</p>
        <p>Thank you for signing up. Please verify your email address to get started.</p>
        <p><a href="${data.verificationLink}" class="button">Verify Email</a></p>
        <p>Or copy and paste this link into your browser:</p>
        <p>${data.verificationLink}</p>
        <div class="footer">
          <p>If you didn't create this account, you can safely ignore this email.</p>
          <p>&copy; ${new Date().getFullYear()} AutoFounder AI. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `,

  'reset-password': (data) => `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .button { display: inline-block; padding: 12px 24px; background: #4F46E5; color: white; text-decoration: none; border-radius: 5px; }
        .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>Password Reset Request</h1>
        <p>Hi ${data.name},</p>
        <p>We received a request to reset your password. Click the button below to set a new password:</p>
        <p><a href="${data.resetLink}" class="button">Reset Password</a></p>
        <p>Or copy and paste this link into your browser:</p>
        <p>${data.resetLink}</p>
        <p>This link will expire in 1 hour.</p>
        <div class="footer">
          <p>If you didn't request a password reset, you can safely ignore this email.</p>
          <p>&copy; ${new Date().getFullYear()} AutoFounder AI. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `,

  'startup-generated': (data) => `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .button { display: inline-block; padding: 12px 24px; background: #4F46E5; color: white; text-decoration: none; border-radius: 5px; }
        .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>Your Startup is Ready! 🚀</h1>
        <p>Hi ${data.name},</p>
        <p>Great news! Your AI-generated startup package for <strong>${data.startupName}</strong> is ready.</p>
        <p>We've created:</p>
        <ul>
          <li>Business Model Canvas</li>
          <li>Brand Identity & Logo Concepts</li>
          <li>Pitch Deck</li>
          <li>Financial Projections</li>
          <li>Landing Page Prototype</li>
          <li>MVP Roadmap</li>
          <li>Marketing Plan</li>
        </ul>
        <p><a href="${data.startupLink}" class="button">View Your Startup</a></p>
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} AutoFounder AI. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `,

  'subscription-success': (data) => `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .button { display: inline-block; padding: 12px 24px; background: #4F46E5; color: white; text-decoration: none; border-radius: 5px; }
        .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>Welcome to ${data.tier} Plan! 🎉</h1>
        <p>Hi ${data.name},</p>
        <p>Thank you for subscribing to AutoFounder AI ${data.tier} plan.</p>
        <p>You now have access to:</p>
        <ul>
          ${data.features.map((f: string) => `<li>${f}</li>`).join('')}
        </ul>
        <p><a href="${data.dashboardLink}" class="button">Go to Dashboard</a></p>
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} AutoFounder AI. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `
};

export const sendEmail = async (options: EmailOptions): Promise<void> => {
  try {
    const htmlContent = emailTemplates[options.template](options.data);

    const msg: sgMail.MailDataRequired = {
      to: options.to,
      from: {
        email: process.env.FROM_EMAIL || 'noreply@autofounder.ai',
        name: process.env.FROM_NAME || 'AutoFounder AI'
      },
      subject: options.subject,
      html: htmlContent,
      attachments: options.attachments
    };

    await sgMail.send(msg);
    logger.info(`Email sent to ${options.to}: ${options.subject}`);
  } catch (error) {
    logger.error('Failed to send email:', error);
    throw error;
  }
};

export const sendBulkEmail = async (emails: EmailOptions[]): Promise<void> => {
  try {
    const messages = emails.map(email => {
      const htmlContent = emailTemplates[email.template](email.data);
      return {
        to: email.to,
        from: {
          email: process.env.FROM_EMAIL || 'noreply@autofounder.ai',
          name: process.env.FROM_NAME || 'AutoFounder AI'
        },
        subject: email.subject,
        html: htmlContent,
        attachments: email.attachments
      };
    });

    await sgMail.send(messages as any);
    logger.info(`Bulk email sent to ${emails.length} recipients`);
  } catch (error) {
    logger.error('Failed to send bulk email:', error);
    throw error;
  }
};
