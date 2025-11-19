import { generateChatCompletion, ChatMessage } from './openai.service';
import { logger } from '../utils/logger';
import { IndustryCategory } from '@prisma/client';

export interface StartupInput {
  industry: IndustryCategory;
  targetMarket: string[];
  problemStatement: string;
  solution: string;
  userInterests: string[];
  budget?: number;
  goals: string[];
}

export interface BusinessModel {
  valueProposition: string;
  customerSegments: string[];
  channels: string[];
  customerRelationships: string[];
  revenueStreams: Array<{
    name: string;
    description: string;
    pricingModel: string;
    estimatedRevenue: string;
  }>;
  keyResources: string[];
  keyActivities: string[];
  keyPartnerships: string[];
  costStructure: Array<{
    name: string;
    description: string;
    estimatedCost: string;
  }>;
  competitiveAdvantage: string[];
}

export const generateBusinessModel = async (
  input: StartupInput
): Promise<BusinessModel> => {
  logger.info('Generating business model...');

  const systemPrompt = `You are an expert business strategist and startup consultant.
Your task is to create comprehensive business model canvases for new ventures.
Provide detailed, actionable insights based on industry best practices and market research.
Return your response as a valid JSON object.`;

  const userPrompt = `Create a detailed business model canvas for a ${input.industry} startup with the following details:

Problem Statement: ${input.problemStatement}
Solution: ${input.solution}
Target Market: ${input.targetMarket.join(', ')}
Budget: ${input.budget ? `$${input.budget}` : 'Not specified'}
Goals: ${input.goals.join(', ')}
User Interests: ${input.userInterests.join(', ')}

Include:
1. Clear value proposition
2. Customer segments (be specific)
3. Distribution channels
4. Customer relationships strategy
5. Multiple revenue streams with pricing models
6. Key resources needed
7. Key activities to perform
8. Strategic partnerships
9. Detailed cost structure
10. Competitive advantages

Return a JSON object with this exact structure:
{
  "valueProposition": "string",
  "customerSegments": ["string"],
  "channels": ["string"],
  "customerRelationships": ["string"],
  "revenueStreams": [{"name": "string", "description": "string", "pricingModel": "string", "estimatedRevenue": "string"}],
  "keyResources": ["string"],
  "keyActivities": ["string"],
  "keyPartnerships": ["string"],
  "costStructure": [{"name": "string", "description": "string", "estimatedCost": "string"}],
  "competitiveAdvantage": ["string"]
}`;

  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ];

  const response = await generateChatCompletion(messages, {
    jsonMode: true,
    temperature: 0.8
  });

  return JSON.parse(response);
};

export interface BrandIdentity {
  brandName: string;
  tagline: string;
  missionStatement: string;
  visionStatement: string;
  brandValues: string[];
  brandPersonality: string[];
  colorPalette: {
    primary: string;
    secondary: string;
    accent: string;
    neutral: string[];
  };
  typography: {
    heading: string;
    body: string;
    accent: string;
  };
  logoConceptDescription: string;
  visualStyle: string;
  toneOfVoice: string;
  brandGuidelines: string[];
}

export const generateBrandIdentity = async (
  input: StartupInput,
  businessModel: BusinessModel
): Promise<BrandIdentity> => {
  logger.info('Generating brand identity...');

  const systemPrompt = `You are a world-class brand strategist and creative director.
Create unique, memorable brand identities that resonate with target audiences.
Return your response as a valid JSON object.`;

  const userPrompt = `Create a comprehensive brand identity for a ${input.industry} startup:

Value Proposition: ${businessModel.valueProposition}
Target Audience: ${businessModel.customerSegments.join(', ')}
Problem: ${input.problemStatement}
Solution: ${input.solution}

Generate:
1. Unique brand name (creative, memorable, available domain)
2. Compelling tagline
3. Mission and vision statements
4. Core brand values
5. Brand personality traits
6. Color palette (hex codes)
7. Typography recommendations
8. Logo concept descriptions
9. Visual style guidelines
10. Tone of voice
11. Brand guidelines

Return a JSON object matching this structure:
{
  "brandName": "string",
  "tagline": "string",
  "missionStatement": "string",
  "visionStatement": "string",
  "brandValues": ["string"],
  "brandPersonality": ["string"],
  "colorPalette": {
    "primary": "#hex",
    "secondary": "#hex",
    "accent": "#hex",
    "neutral": ["#hex"]
  },
  "typography": {
    "heading": "Font Name",
    "body": "Font Name",
    "accent": "Font Name"
  },
  "logoConceptDescription": "string",
  "visualStyle": "string",
  "toneOfVoice": "string",
  "brandGuidelines": ["string"]
}`;

  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ];

  const response = await generateChatCompletion(messages, {
    jsonMode: true,
    temperature: 0.9
  });

  return JSON.parse(response);
};

export interface PitchDeck {
  slides: Array<{
    title: string;
    content: string;
    visualSuggestions: string;
    speakerNotes: string;
  }>;
  keyMessages: string[];
  callToAction: string;
}

export const generatePitchDeck = async (
  input: StartupInput,
  businessModel: BusinessModel,
  brandIdentity: BrandIdentity
): Promise<PitchDeck> => {
  logger.info('Generating pitch deck...');

  const systemPrompt = `You are an expert pitch deck creator who has helped raise millions in funding.
Create compelling, investor-ready pitch decks that tell a story and drive action.
Return your response as a valid JSON object.`;

  const userPrompt = `Create a comprehensive pitch deck for:

Brand: ${brandIdentity.brandName}
Tagline: ${brandIdentity.tagline}
Industry: ${input.industry}
Problem: ${input.problemStatement}
Solution: ${input.solution}
Value Proposition: ${businessModel.valueProposition}
Revenue Streams: ${businessModel.revenueStreams.map(r => r.name).join(', ')}
Target Market: ${businessModel.customerSegments.join(', ')}

Create 12-15 slides covering:
1. Opening/Hook
2. Problem
3. Solution
4. Market Opportunity
5. Product/Demo
6. Business Model
7. Traction
8. Marketing Strategy
9. Competition
10. Competitive Advantage
11. Team
12. Financial Projections
13. Funding Ask
14. Use of Funds
15. Closing/Thank You

For each slide provide:
- Compelling title
- Concise content (bullet points)
- Visual suggestions
- Speaker notes

Return JSON:
{
  "slides": [
    {
      "title": "string",
      "content": "string",
      "visualSuggestions": "string",
      "speakerNotes": "string"
    }
  ],
  "keyMessages": ["string"],
  "callToAction": "string"
}`;

  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ];

  const response = await generateChatCompletion(messages, {
    jsonMode: true,
    temperature: 0.7,
    maxTokens: 6000
  });

  return JSON.parse(response);
};

export interface FinancialProjections {
  assumptions: Record<string, any>;
  revenue: {
    monthly: number[];
    yearly: number[];
    breakdown: Record<string, number[]>;
  };
  expenses: {
    monthly: number[];
    yearly: number[];
    breakdown: Record<string, number[]>;
  };
  profit: {
    monthly: number[];
    yearly: number[];
  };
  cashFlow: {
    monthly: number[];
    yearly: number[];
  };
  breakEvenAnalysis: {
    month: number;
    units: number;
    revenue: number;
  };
  fundingRequirements: {
    amount: number;
    allocation: Record<string, number>;
    milestones: string[];
  };
  keyMetrics: {
    cac: number;
    ltv: number;
    ltvCacRatio: number;
    burnRate: number;
    runway: number;
    grossMargin: number;
  };
}

export const generateFinancialProjections = async (
  input: StartupInput,
  businessModel: BusinessModel
): Promise<FinancialProjections> => {
  logger.info('Generating financial projections...');

  const systemPrompt = `You are a financial analyst and CFO with expertise in startup financial modeling.
Create realistic, detailed financial projections based on industry benchmarks.
Return your response as a valid JSON object with numerical values.`;

  const userPrompt = `Create 3-year financial projections for a ${input.industry} startup:

Revenue Streams: ${JSON.stringify(businessModel.revenueStreams)}
Cost Structure: ${JSON.stringify(businessModel.costStructure)}
Target Market: ${businessModel.customerSegments.join(', ')}
Budget: ${input.budget || 'Not specified'}

Generate:
1. Revenue projections (monthly for year 1, yearly for years 2-3)
2. Operating expenses breakdown
3. Profit/loss projections
4. Cash flow analysis
5. Break-even analysis
6. Funding requirements and allocation
7. Key financial metrics (CAC, LTV, burn rate, etc.)

Use realistic assumptions for ${input.industry} industry.

Return JSON matching this structure with actual numbers:
{
  "assumptions": {
    "monthlyGrowthRate": 0.15,
    "customerAcquisitionCost": 50,
    "lifetimeValue": 500,
    "churnRate": 0.05
  },
  "revenue": {
    "monthly": [numbers for 12 months],
    "yearly": [year1, year2, year3],
    "breakdown": {"stream1": [numbers], "stream2": [numbers]}
  },
  "expenses": {
    "monthly": [numbers for 12 months],
    "yearly": [year1, year2, year3],
    "breakdown": {"category1": [numbers], "category2": [numbers]}
  },
  "profit": {
    "monthly": [numbers],
    "yearly": [numbers]
  },
  "cashFlow": {
    "monthly": [numbers],
    "yearly": [numbers]
  },
  "breakEvenAnalysis": {
    "month": 8,
    "units": 1000,
    "revenue": 50000
  },
  "fundingRequirements": {
    "amount": 500000,
    "allocation": {"product": 200000, "marketing": 150000},
    "milestones": ["string"]
  },
  "keyMetrics": {
    "cac": 50,
    "ltv": 500,
    "ltvCacRatio": 10,
    "burnRate": 25000,
    "runway": 18,
    "grossMargin": 0.75
  }
}`;

  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ];

  const response = await generateChatCompletion(messages, {
    jsonMode: true,
    temperature: 0.5
  });

  return JSON.parse(response);
};

export interface LandingPage {
  hero: {
    headline: string;
    subheadline: string;
    cta: string;
    image: string;
  };
  features: Array<{
    title: string;
    description: string;
    icon: string;
  }>;
  benefits: Array<{
    title: string;
    description: string;
  }>;
  socialProof: {
    testimonials: Array<{
      quote: string;
      author: string;
      role: string;
      company: string;
    }>;
    stats: Array<{
      value: string;
      label: string;
    }>;
  };
  pricing: Array<{
    name: string;
    price: string;
    features: string[];
    cta: string;
    highlighted: boolean;
  }>;
  faq: Array<{
    question: string;
    answer: string;
  }>;
  footer: {
    about: string;
    links: Record<string, string[]>;
    social: Record<string, string>;
  };
}

export const generateLandingPage = async (
  input: StartupInput,
  businessModel: BusinessModel,
  brandIdentity: BrandIdentity
): Promise<LandingPage> => {
  logger.info('Generating landing page...');

  const systemPrompt = `You are a conversion optimization expert and UX copywriter.
Create high-converting landing pages that drive user action.
Return your response as a valid JSON object.`;

  const userPrompt = `Create a comprehensive landing page for:

Brand: ${brandIdentity.brandName}
Tagline: ${brandIdentity.tagline}
Value Proposition: ${businessModel.valueProposition}
Target Audience: ${businessModel.customerSegments.join(', ')}
Solution: ${input.solution}
Tone: ${brandIdentity.toneOfVoice}

Include:
1. Hero section with compelling headline and CTA
2. Key features (5-6)
3. Benefits section
4. Social proof (testimonials and stats)
5. Pricing tiers (3 options)
6. FAQ section (8-10 questions)
7. Footer content

Make it conversion-focused and persuasive.

Return JSON:
{
  "hero": {
    "headline": "string",
    "subheadline": "string",
    "cta": "string",
    "image": "description of hero image"
  },
  "features": [
    {
      "title": "string",
      "description": "string",
      "icon": "icon name"
    }
  ],
  "benefits": [
    {
      "title": "string",
      "description": "string"
    }
  ],
  "socialProof": {
    "testimonials": [
      {
        "quote": "string",
        "author": "string",
        "role": "string",
        "company": "string"
      }
    ],
    "stats": [
      {
        "value": "string",
        "label": "string"
      }
    ]
  },
  "pricing": [
    {
      "name": "string",
      "price": "string",
      "features": ["string"],
      "cta": "string",
      "highlighted": boolean
    }
  ],
  "faq": [
    {
      "question": "string",
      "answer": "string"
    }
  ],
  "footer": {
    "about": "string",
    "links": {
      "Product": ["string"],
      "Company": ["string"],
      "Resources": ["string"]
    },
    "social": {
      "twitter": "url",
      "linkedin": "url",
      "facebook": "url"
    }
  }
}`;

  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ];

  const response = await generateChatCompletion(messages, {
    jsonMode: true,
    temperature: 0.8,
    maxTokens: 6000
  });

  return JSON.parse(response);
};

export interface MVPRoadmap {
  phases: Array<{
    name: string;
    duration: string;
    description: string;
    milestones: Array<{
      title: string;
      description: string;
      deliverables: string[];
      successCriteria: string[];
    }>;
  }>;
  technicalStack: {
    frontend: string[];
    backend: string[];
    database: string[];
    infrastructure: string[];
    tools: string[];
  };
  team: Array<{
    role: string;
    responsibilities: string[];
    skillsRequired: string[];
  }>;
  timeline: {
    totalDuration: string;
    startDate: string;
    estimatedLaunch: string;
  };
  budget: {
    development: number;
    infrastructure: number;
    tools: number;
    contingency: number;
    total: number;
  };
}

export const generateMVPRoadmap = async (
  input: StartupInput,
  businessModel: BusinessModel
): Promise<MVPRoadmap> => {
  logger.info('Generating MVP roadmap...');

  const systemPrompt = `You are a product manager and technical architect with expertise in building MVPs.
Create detailed, actionable roadmaps for launching successful products.
Return your response as a valid JSON object.`;

  const userPrompt = `Create a comprehensive MVP roadmap for a ${input.industry} startup:

Solution: ${input.solution}
Key Features: ${businessModel.keyActivities.join(', ')}
Budget: ${input.budget || 'Not specified'}
Goals: ${input.goals.join(', ')}

Include:
1. Development phases (Planning, Design, Development, Testing, Launch)
2. Specific milestones and deliverables
3. Recommended tech stack
4. Team structure and roles
5. Timeline estimates
6. Budget breakdown

Return JSON:
{
  "phases": [
    {
      "name": "string",
      "duration": "string",
      "description": "string",
      "milestones": [
        {
          "title": "string",
          "description": "string",
          "deliverables": ["string"],
          "successCriteria": ["string"]
        }
      ]
    }
  ],
  "technicalStack": {
    "frontend": ["string"],
    "backend": ["string"],
    "database": ["string"],
    "infrastructure": ["string"],
    "tools": ["string"]
  },
  "team": [
    {
      "role": "string",
      "responsibilities": ["string"],
      "skillsRequired": ["string"]
    }
  ],
  "timeline": {
    "totalDuration": "6 months",
    "startDate": "Month 1",
    "estimatedLaunch": "Month 6"
  },
  "budget": {
    "development": 100000,
    "infrastructure": 10000,
    "tools": 5000,
    "contingency": 15000,
    "total": 130000
  }
}`;

  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ];

  const response = await generateChatCompletion(messages, {
    jsonMode: true,
    temperature: 0.6,
    maxTokens: 5000
  });

  return JSON.parse(response);
};

export interface MarketingPlan {
  executiveSummary: string;
  targetAudience: {
    primaryPersona: {
      name: string;
      demographics: Record<string, string>;
      psychographics: Record<string, string>;
      painPoints: string[];
      goals: string[];
    };
    secondaryPersonas: Array<{
      name: string;
      description: string;
    }>;
  };
  competitorAnalysis: Array<{
    name: string;
    strengths: string[];
    weaknesses: string[];
    marketPosition: string;
  }>;
  marketingChannels: Array<{
    channel: string;
    tactics: string[];
    budget: number;
    expectedROI: string;
    kpis: string[];
  }>;
  contentStrategy: {
    pillars: string[];
    formats: string[];
    frequency: string;
    distribution: string[];
  };
  goToMarketStrategy: {
    phases: Array<{
      name: string;
      duration: string;
      activities: string[];
      goals: string[];
    }>;
  };
  budget: {
    total: number;
    allocation: Record<string, number>;
  };
  kpis: Array<{
    metric: string;
    target: string;
    measurement: string;
  }>;
}

export const generateMarketingPlan = async (
  input: StartupInput,
  businessModel: BusinessModel,
  brandIdentity: BrandIdentity
): Promise<MarketingPlan> => {
  logger.info('Generating marketing plan...');

  const systemPrompt = `You are a growth marketing expert and digital strategist.
Create comprehensive, data-driven marketing plans that drive customer acquisition and retention.
Return your response as a valid JSON object.`;

  const userPrompt = `Create a comprehensive marketing plan for:

Brand: ${brandIdentity.brandName}
Industry: ${input.industry}
Value Proposition: ${businessModel.valueProposition}
Target Customers: ${businessModel.customerSegments.join(', ')}
Channels: ${businessModel.channels.join(', ')}
Budget: ${input.budget || 'Not specified'}

Include:
1. Executive summary
2. Detailed target audience personas
3. Competitor analysis (3-5 competitors)
4. Multi-channel marketing strategy
5. Content strategy
6. Go-to-market phases
7. Budget allocation
8. KPIs and success metrics

Return JSON matching this structure:
{
  "executiveSummary": "string",
  "targetAudience": {
    "primaryPersona": {
      "name": "string",
      "demographics": {"age": "string", "location": "string"},
      "psychographics": {"interests": "string", "values": "string"},
      "painPoints": ["string"],
      "goals": ["string"]
    },
    "secondaryPersonas": [
      {
        "name": "string",
        "description": "string"
      }
    ]
  },
  "competitorAnalysis": [
    {
      "name": "string",
      "strengths": ["string"],
      "weaknesses": ["string"],
      "marketPosition": "string"
    }
  ],
  "marketingChannels": [
    {
      "channel": "string",
      "tactics": ["string"],
      "budget": 10000,
      "expectedROI": "string",
      "kpis": ["string"]
    }
  ],
  "contentStrategy": {
    "pillars": ["string"],
    "formats": ["string"],
    "frequency": "string",
    "distribution": ["string"]
  },
  "goToMarketStrategy": {
    "phases": [
      {
        "name": "string",
        "duration": "string",
        "activities": ["string"],
        "goals": ["string"]
      }
    ]
  },
  "budget": {
    "total": 100000,
    "allocation": {
      "paidAds": 40000,
      "content": 20000,
      "tools": 10000
    }
  },
  "kpis": [
    {
      "metric": "string",
      "target": "string",
      "measurement": "string"
    }
  ]
}`;

  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ];

  const response = await generateChatCompletion(messages, {
    jsonMode: true,
    temperature: 0.7,
    maxTokens: 6000
  });

  return JSON.parse(response);
};
