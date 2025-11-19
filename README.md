# AutoFounder AI - AI-Powered Startup Generator Platform

![AutoFounder AI](https://img.shields.io/badge/Version-1.0.0-blue)
![License](https://img.shields.io/badge/License-MIT-green)
![Node](https://img.shields.io/badge/Node-20.x-brightgreen)
![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)
![Next.js](https://img.shields.io/badge/Next.js-14.0-black)

## 🚀 Overview

AutoFounder AI is a comprehensive, enterprise-grade platform that generates fully documented startup ideas using advanced AI. The platform creates complete startup packages including business models, branding, pitch decks, financial projections, landing page prototypes, MVP roadmaps, and marketing plans.

### ✨ Key Features

- **AI-Powered Generation**: Leverages GPT-4 to generate comprehensive startup packages
- **Business Model Canvas**: Detailed business models with value propositions, revenue streams, and cost structures
- **Brand Identity**: Complete branding including logo concepts, color palettes, typography, and brand guidelines
- **Pitch Deck**: Investor-ready pitch decks with 12-15 slides covering all essential aspects
- **Financial Projections**: 3-year financial models with revenue, expenses, cash flow, and key metrics
- **Landing Page Generator**: High-converting landing pages with copy, design, and structure
- **MVP Roadmap**: Detailed development roadmaps with phases, milestones, and tech stack recommendations
- **Marketing Plan**: Multi-channel marketing strategies with budget allocation and KPIs
- **Templates Marketplace**: Buy and sell startup templates
- **Subscription Management**: Stripe-powered subscription system with multiple tiers
- **Real-time Collaboration**: Team collaboration features with Socket.IO
- **Document Export**: Export to PDF, DOCX, and other formats
- **Admin Panel**: Comprehensive admin dashboard with analytics
- **API Access**: RESTful API for programmatic access (PRO/ENTERPRISE tiers)

## 🏗️ Architecture

```
autofounder-ai/
├── backend/                  # Node.js/Express API
│   ├── src/
│   │   ├── controllers/     # Request handlers
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic
│   │   │   ├── ai-generator.service.ts    # AI generation engine
│   │   │   ├── openai.service.ts          # OpenAI integration
│   │   │   ├── email.service.ts           # Email notifications
│   │   │   ├── queue.service.ts           # Background jobs
│   │   │   └── redis.service.ts           # Caching layer
│   │   ├── middleware/      # Auth, validation, error handling
│   │   ├── utils/           # Helper functions
│   │   └── index.ts         # App entry point
│   └── prisma/
│       └── schema.prisma    # Database schema
├── frontend/                # Next.js application
│   └── src/
│       ├── app/            # Next.js 14 app directory
│       ├── components/     # React components
│       ├── lib/            # Utilities and API client
│       ├── hooks/          # Custom React hooks
│       ├── store/          # State management (Zustand)
│       └── types/          # TypeScript definitions
└── shared/                 # Shared types and utilities
```

## 🛠️ Tech Stack

### Backend
- **Runtime**: Node.js 20.x
- **Framework**: Express.js
- **Language**: TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Cache**: Redis
- **Queue**: Bull (Redis-based)
- **AI**: OpenAI GPT-4 API
- **Payments**: Stripe
- **Email**: SendGrid
- **WebSockets**: Socket.IO
- **Document Generation**: PDFKit, Puppeteer
- **Authentication**: JWT

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **UI**: React 18
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **API Client**: Axios
- **Forms**: React Hook Form + Zod
- **Charts**: Recharts
- **Animations**: Framer Motion
- **Notifications**: React Hot Toast

### DevOps
- **Containerization**: Docker
- **CI/CD**: GitHub Actions
- **Monitoring**: Winston (logging)
- **Testing**: Jest, Supertest

## 📦 Installation

### Prerequisites
- Node.js 20.x or higher
- PostgreSQL 14+
- Redis 6+
- npm or yarn

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/autofounder-ai.git
cd autofounder-ai
```

### 2. Install Dependencies
```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 3. Environment Setup

#### Backend (.env)
```bash
cd backend
cp .env.example .env
```

Edit `backend/.env` with your configuration:
```env
# Application
NODE_ENV=development
PORT=5000
API_VERSION=v1
APP_URL=http://localhost:3000

# Database
DATABASE_URL="postgresql://user:password@localhost:5432/autofounder_db"

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT
JWT_SECRET=your-secret-key-change-this
JWT_EXPIRES_IN=7d

# OpenAI
OPENAI_API_KEY=sk-your-openai-api-key
OPENAI_MODEL=gpt-4-turbo-preview

# Stripe
STRIPE_SECRET_KEY=sk_test_your-stripe-key
STRIPE_WEBHOOK_SECRET=whsec_your-webhook-secret

# SendGrid
SENDGRID_API_KEY=SG.your-sendgrid-key
FROM_EMAIL=noreply@autofounder.ai
```

#### Frontend (.env.local)
```bash
cd frontend
cp .env.example .env.local
```

Edit `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your-stripe-key
```

### 4. Database Setup
```bash
cd backend

# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev

# (Optional) Seed database
npm run seed
```

### 5. Start Development Servers

#### Option 1: Run all services concurrently
```bash
# From root directory
npm run dev
```

#### Option 2: Run services separately
```bash
# Terminal 1: Backend
cd backend
npm run dev

# Terminal 2: Frontend
cd frontend
npm run dev

# Terminal 3: Redis (if not running as service)
redis-server
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- API Documentation: http://localhost:5000/api/v1

## 🚀 Deployment

### Production Build

#### Backend
```bash
cd backend
npm run build
npm start
```

#### Frontend
```bash
cd frontend
npm run build
npm start
```

### Docker Deployment
```bash
# Build and run with Docker Compose
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Environment Variables for Production
Ensure all sensitive environment variables are properly set in your production environment:
- OpenAI API key with sufficient credits
- Stripe production keys
- PostgreSQL connection string
- Redis connection details
- SendGrid API key
- Secure JWT secrets

## 📚 API Documentation

### Authentication
```bash
POST /api/v1/auth/register        # Register new user
POST /api/v1/auth/login           # Login
POST /api/v1/auth/refresh-token   # Refresh JWT token
POST /api/v1/auth/forgot-password # Request password reset
POST /api/v1/auth/reset-password  # Reset password
```

### Startups
```bash
POST   /api/v1/startups              # Create startup
GET    /api/v1/startups              # Get user's startups
GET    /api/v1/startups/:id          # Get startup by ID
PUT    /api/v1/startups/:id          # Update startup
DELETE /api/v1/startups/:id          # Delete startup
POST   /api/v1/startups/:id/generate # Generate startup with AI
GET    /api/v1/startups/:id/status   # Get generation status
POST   /api/v1/startups/:id/publish  # Publish/unpublish startup
```

### Templates
```bash
GET    /api/v1/templates         # Browse templates
GET    /api/v1/templates/:id     # Get template details
POST   /api/v1/templates         # Create template (auth)
PUT    /api/v1/templates/:id     # Update template (auth)
DELETE /api/v1/templates/:id     # Delete template (auth)
POST   /api/v1/templates/:id/review # Review template (auth)
```

### Payments
```bash
POST /api/v1/payments/checkout                # Create checkout session
POST /api/v1/payments/portal                  # Create portal session
GET  /api/v1/payments/subscription            # Get subscription info
POST /api/v1/payments/subscription/cancel     # Cancel subscription
POST /api/v1/payments/purchase/template/:id   # Purchase template
```

## 🎯 Usage

### Generating a Startup

1. **Register/Login**: Create an account or login
2. **Create Startup**: Fill in the startup form with:
   - Industry category
   - Problem statement
   - Solution description
   - Target market
   - Budget and goals
3. **Generate**: Click "Generate" to start AI processing
4. **Monitor Progress**: Watch real-time generation progress
5. **Review Results**: Access your complete startup package including:
   - Business model canvas
   - Brand identity and logo concepts
   - Investor pitch deck
   - 3-year financial projections
   - Landing page prototype
   - MVP development roadmap
   - Marketing plan and strategy
6. **Export**: Download as PDF, DOCX, or JSON
7. **Publish**: Share publicly or keep private

### Subscription Tiers

#### FREE
- 1 startup generation
- Basic templates
- Community support
- 14-day trial

#### BASIC ($29/month)
- 5 startups per month
- Basic business models
- 1-year financial projections
- Email support

#### PRO ($99/month)
- Unlimited startups
- Advanced AI models
- 3-year financial projections
- Version history
- Export to PDF/DOCX
- Priority support
- Premium templates

#### ENTERPRISE ($299/month)
- Everything in Pro
- Team collaboration
- API access
- Custom branding
- Dedicated support
- Advanced analytics
- Custom integrations

## 🧪 Testing

```bash
# Backend tests
cd backend
npm test
npm run test:watch
npm run test:coverage

# Frontend tests
cd frontend
npm test
npm run test:watch
```

## 🔒 Security

- JWT-based authentication
- Password hashing with bcrypt
- Rate limiting on API endpoints
- CORS configuration
- Helmet.js for security headers
- Input validation with Zod
- SQL injection prevention (Prisma ORM)
- XSS protection
- CSRF tokens for sensitive operations

## 📊 Performance

- Redis caching for frequently accessed data
- Database query optimization with indexes
- Background job processing with Bull queues
- CDN for static assets
- Image optimization
- Code splitting in frontend
- Server-side rendering (SSR) where beneficial
- API response compression

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Team

- **Development Team**: AutoFounder AI Team
- **AI Research**: Powered by OpenAI GPT-4
- **Design**: Modern UI/UX principles

## 📧 Support

- Email: support@autofounder.ai
- Documentation: https://docs.autofounder.ai
- Issues: https://github.com/yourusername/autofounder-ai/issues

## 🎉 Acknowledgments

- OpenAI for GPT-4 API
- Stripe for payment processing
- The open-source community

## 🗺️ Roadmap

### Q1 2024
- [ ] Mobile applications (iOS/Android)
- [ ] Advanced AI models (GPT-4 Turbo)
- [ ] Integration with popular tools (Notion, Slack, etc.)
- [ ] White-label solutions

### Q2 2024
- [ ] AI chat assistant for startup advice
- [ ] Competitor analysis automation
- [ ] Market research integration
- [ ] Investment matching platform

### Q3 2024
- [ ] Video pitch generation
- [ ] Legal document templates
- [ ] Startup accelerator partnerships
- [ ] International expansion

---

Built with ❤️ by the AutoFounder AI Team

**Start building your dream startup today!** 🚀
