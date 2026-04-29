const { SubscriptionPlan, PlanFeature } = require('../models');
const { createNewSubscriptionPlan } = require('../services/stripe-service');

module.exports = {
  async up() {
    const existsPlans = await SubscriptionPlan.count({
      where: { isActive: true },
    });
    if (existsPlans > 0) return;

    const plans = [
      {
        name: 'Free',
        type: 'Free',
        description: '7-day trial.',
        price: 0,
        interval: 'week',
        trialPeriodDays: 7,
        isTrialPeriodAllowed: true,
      },
      {
        name: 'Basic Monthly',
        type: 'Basic',
        description: 'Monthly subscription.',
        price: 499.99,
        interval: 'month',
        trialPeriodDays: 0,
        isTrialPeriodAllowed: false,
      },
      {
        name: 'Basic Yearly',
        type: 'Basic',
        description: 'Yearly subscription.',
        price: 5000,
        interval: 'year',
        trialPeriodDays: 0,
        isTrialPeriodAllowed: false,
      },
      {
        name: 'Pro Monthly',
        type: 'Pro',
        description: 'Monthly subscription for professionals.',
        price: 999.99,
        interval: 'month',
        trialPeriodDays: 0,
        isTrialPeriodAllowed: false,
      },
      {
        name: 'Pro Yearly',
        type: 'Pro',
        description: 'Yearly subscription for professionals.',
        price: 10000,
        interval: 'year',
        trialPeriodDays: 0,
        isTrialPeriodAllowed: false,
      },
    ];

    const features = {
      Free: [
        {
          name: 'Automated SMS Messaging',
          value: null,
          description: 'Automated SMS Messaging',
        },
        {
          name: 'AI Messaging',
          value: 200000000,
          description: '200 million monthly AI tokens.',
        },
        {
          name: 'Doc Upload Limit',
          value: 10,
          description: '10GB per agent.',
        },
        {
          name: 'Campaign Keys',
          value: 1,
          description: '1 key for campaign.',
        },
        {
          name: 'Knowledge Hub',
          value: null,
          description: 'Use existing knowledge sources with AI.',
        },
        {
          name: 'Agent Persona',
          value: 1,
          description: '1 customizable agent.',
        },
        {
          name: 'Feedback',
          value: null,
          description: 'Provide natural language feedback.',
        },
        {
          name: 'Calendar Integrations',
          value: null,
          description: 'Connect your calendars.',
        },
        {
          name: 'CRM Integrations',
          value: null,
          description: 'Integrate with CRMs including Hubspot.',
        },
        {
          name: 'Ad Platform Integrations',
          value: null,
          description: 'Integrate with Meta ad platforms.',
        },
        {
          name: 'Chat Handoff',
          value: null,
          description: 'Transfer chat from AI Agent to Human Agent.',
        },
        {
          name: 'Social Media Messaging',
          value: null,
          description: 'Support Facebook, Instagram.',
        },
        {
          name: 'Conversation Tracking',
          value: null,
          description: 'View and filter conversations.',
        },
        {
          name: 'Conversation Analytics',
          value: null,
          description: 'Analytics of conversations.',
        },
      ],
      'Basic Monthly': [
        {
          name: 'Automated SMS Messaging',
          value: null,
          description: 'Automated SMS Messaging',
        },
        {
          name: 'SMS',
          value: 4000,
          description: '4,000 monthly SMS credits',
        },
        {
          name: 'AI Messaging',
          value: 200000000,
          description: '200 million monthly AI tokens.',
        },
        {
          name: 'Doc Upload Limit',
          value: 10,
          description: '10GB per agent.',
        },
        {
          name: 'Campaign Keys',
          value: 5,
          description: '5 keys for campaigns.',
        },
        {
          name: 'Knowledge Hub',
          value: null,
          description: 'Use existing knowledge sources with AI.',
        },
        {
          name: 'Agent Persona',
          value: 1,
          description: '1 customizable agent.',
        },
        {
          name: 'Feedback',
          value: null,
          description: 'Provide natural language feedback.',
        },
        {
          name: 'Calendar Integrations',
          value: null,
          description: 'Connect your calendars.',
        },
        {
          name: 'CRM Integrations',
          value: null,
          description: 'Integrate with CRMs including Hubspot.',
        },
        {
          name: 'Ad Platform Integrations',
          value: null,
          description: 'Integrate with Meta ad platforms.',
        },
        {
          name: 'Chat Handoff',
          value: null,
          description: 'Transfer chat from AI Agent to Human Agent.',
        },
        {
          name: 'Social Media Messaging',
          value: null,
          description: 'Support Facebook, Instagram.',
        },
        {
          name: 'Conversation Tracking',
          value: null,
          description: 'View and filter conversations.',
        },
        {
          name: 'Conversation Analytics',
          value: null,
          description: 'Analytics of conversations.',
        },
      ],
      'Basic Yearly': [
        {
          name: 'Automated SMS Messaging',
          value: null,
          description: 'Automated SMS Messaging',
        },
        {
          name: 'SMS',
          value: 4000,
          description: '4,000 monthly SMS credits',
        },
        {
          name: 'AI Messaging',
          value: 200000000,
          description: '200 million monthly AI tokens.',
        },
        {
          name: 'Doc Upload Limit',
          value: 10,
          description: '10GB per agent.',
        },
        {
          name: 'Campaign Keys',
          value: 5,
          description: '5 keys for campaigns.',
        },
        {
          name: 'Knowledge Hub',
          value: null,
          description: 'Use existing knowledge sources with AI.',
        },
        {
          name: 'Agent Persona',
          value: 1,
          description: '1 customizable agent.',
        },
        {
          name: 'Feedback',
          value: null,
          description: 'Provide natural language feedback.',
        },
        {
          name: 'Calendar Integrations',
          value: null,
          description: 'Connect your calendars.',
        },
        {
          name: 'CRM Integrations',
          value: null,
          description: 'Integrate with CRMs including Hubspot.',
        },
        {
          name: 'Ad Platform Integrations',
          value: null,
          description: 'Integrate with Meta ad platforms.',
        },
        {
          name: 'Chat Handoff',
          value: null,
          description: 'Transfer chat from AI Agent to Human Agent.',
        },
        {
          name: 'Social Media Messaging',
          value: null,
          description: 'Support Facebook,  Instagram.',
        },
        {
          name: 'Conversation Tracking',
          value: null,
          description: 'View and filter conversations.',
        },
        {
          name: 'Conversation Analytics',
          value: null,
          description: 'Analytics of conversations.',
        },
      ],
      'Pro Monthly': [
        {
          name: 'Automated SMS Messaging',
          value: null,
          description: 'Automated SMS Messaging',
        },
        {
          name: 'SMS',
          value: 10000,
          description: '10,000 monthly SMS credits',
        },
        {
          name: 'AI Messaging',
          value: 200000000,
          description: '200 million monthly AI tokens.',
        },
        {
          name: 'Doc Upload Limit',
          value: 10,
          description: '10GB per agent.',
        },
        {
          name: 'Campaign Keys',
          value: 12,
          description: '12 keys for campaigns.',
        },
        {
          name: 'Knowledge Hub',
          value: null,
          description: 'Use existing knowledge sources with AI.',
        },
        {
          name: 'Agent Persona',
          value: 3,
          description: '3 customizable agents.',
        },
        {
          name: 'Feedback',
          value: null,
          description: 'Provide natural language feedback.',
        },
        {
          name: 'Calendar Integrations',
          value: null,
          description: 'Connect your calendars.',
        },
        {
          name: 'CRM Integrations',
          value: null,
          description: 'Integrate with CRMs including Hubspot.',
        },
        {
          name: 'Ad Platform Integrations',
          value: null,
          description: 'Integrate with Meta ad platforms.',
        },
        {
          name: 'Chat Handoff',
          value: null,
          description: 'Transfer chat from AI Agent to Human Agent.',
        },
        {
          name: 'Social Media Messaging',
          value: null,
          description: 'Support Facebook, Instagram.',
        },
        {
          name: 'Conversation Tracking',
          value: null,
          description: 'View and filter conversations.',
        },
        {
          name: 'Conversation Analytics',
          value: null,
          description: 'Analytics of conversations.',
        },
        {
          name: 'Flexible SMS top-ups',
          value: null,
          description: 'Flexible SMS top-ups',
        },
      ],
      'Pro Yearly': [
        {
          name: 'Automated SMS Messaging',
          value: null,
          description: 'Automated SMS Messaging',
        },
        {
          name: 'SMS',
          value: 10000,
          description: '10,000 monthly SMS credits',
        },
        {
          name: 'AI Messaging',
          value: 200000000,
          description: '200 million monthly AI tokens.',
        },
        {
          name: 'Doc Upload Limit',
          value: 10,
          description: '10GB per agent.',
        },
        {
          name: 'Campaign Keys',
          value: 12,
          description: '12 keys for campaigns.',
        },
        {
          name: 'Knowledge Hub',
          value: null,
          description: 'Use existing knowledge sources with AI.',
        },
        {
          name: 'Agent Persona',
          value: 3,
          description: '3 customizable agents.',
        },
        {
          name: 'Feedback',
          value: null,
          description: 'Provide natural language feedback.',
        },
        {
          name: 'Calendar Integrations',
          value: null,
          description: 'Connect your calendars.',
        },
        {
          name: 'CRM Integrations',
          value: null,
          description: 'Integrate with CRMs including Hubspot.',
        },
        {
          name: 'Ad Platform Integrations',
          value: null,
          description: 'Integrate with Meta ad platforms.',
        },
        {
          name: 'Chat Handoff',
          value: null,
          description: 'Transfer chat from AI Agent to Human Agent.',
        },
        {
          name: 'Social Media Messaging',
          value: null,
          description: 'Support Facebook, Instagram.',
        },
        {
          name: 'Conversation Tracking',
          value: null,
          description: 'View and filter conversations.',
        },
        {
          name: 'Conversation Analytics',
          value: null,
          description: 'Analytics of conversations.',
        },
        {
          name: 'Flexible SMS top-ups',
          value: null,
          description: 'Flexible SMS top-ups',
        },
      ],
    };

    const planPromises = plans.map(async (plan) => {
      const stripePlan = await createNewSubscriptionPlan({
        amountCurrency: plan.price,
        interval: plan.interval,
        isTrialPeriodAllowed: plan.isTrialPeriodAllowed,
        trialPeriodDays: plan.trialPeriodDays,
        productName: plan.name,
      });

      const createdPlan = await SubscriptionPlan.create({
        stripeSubscriptionPlanId: stripePlan.id,
        name: plan.name,
        description: plan.description,
        price: plan.price,
        interval: plan.interval,
        isActive: true,
        trialPeriodDays: plan.trialPeriodDays,
        isTrialPeriodAllowed: plan.isTrialPeriodAllowed,
        type: plan.type,
      });

      const planFeatures = features[plan.name].map((feature, position) => ({
        ...feature,
        position,
        subscriptionPlanId: createdPlan.id,
      }));

      await PlanFeature.bulkCreate(planFeatures);
    });

    await Promise.all(planPromises);
  },

  async down() {
    await PlanFeature.destroy({ where: {}, truncate: true });
    await SubscriptionPlan.destroy({ where: {}, truncate: true });
  },
};
