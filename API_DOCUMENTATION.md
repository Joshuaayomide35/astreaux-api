# Astreaux AI Backend - API Documentation

Base URL: `/api`

## Table of Contents
- [Authentication](#authentication)
- [Users](#users)
- [Profile](#profile)
- [Agents](#agents)
- [Campaigns](#campaigns)
- [Campaign Leads](#campaign-leads)
- [Leads](#leads)
- [Chats](#chats)
- [Tags](#tags)
- [Stats](#stats)
- [Subscriptions](#subscriptions)
- [Subscription Plans](#subscription-plans)
- [Payment Methods](#payment-methods)
- [Phone Numbers](#phone-numbers)
- [Facebook Integration](#facebook-integration)
- [Calendly Integration](#calendly-integration)
- [HubSpot Integration](#hubspot-integration)
- [Feedbacks](#feedbacks)

---

## Authentication

### POST /api/login
**Summary:** Login user  
**Tags:** Auth  
**Request Body:**
```json
{
  "email": "string",
  "password": "string"
}
```
**Response:** 200 - User Tokens
```json
{
  "accessToken": "string",
  "refreshToken": "string",
  "userId": "uuid"
}
```

### POST /api/register
**Summary:** Register new User  
**Tags:** Users  
**Request Body:**
```json
{
  "email": "string",
  "password": "string",
  "firstName": "string",
  "lastName": "string",
  "phoneNumber": "string",
  "country": "string"
}
```
**Response:** 200 - Created User with tokens

### POST /api/auth-token-refresh
**Summary:** Issue new access and refresh tokens  
**Tags:** Auth  
**Request Body:**
```json
{
  "userId": "uuid",
  "refreshToken": "string"
}
```
**Response:** 200 - New tokens

### POST /api/forgot-password
**Summary:** Send forgot password email  
**Tags:** Auth  
**Request Body:**
```json
{
  "email": "string"
}
```
**Response:** 200
```json
{
  "sent": true
}
```

### GET /api/forgot-password-token
**Summary:** Get email and token  
**Tags:** Auth  
**Query Parameters:**
- `token` (string, required) - Reset token

**Response:** 200
```json
{
  "token": "string",
  "email": "string"
}
```

### POST /api/reset-password
**Summary:** Reset password with token  
**Tags:** Auth  
**Request Body:**
```json
{
  "token": "string",
  "password": "string"
}
```
**Response:** 204 - Password reset successfully

---

## Users

### GET /api/users
**Summary:** Get users list  
**Tags:** Users  
**Authentication:** JWT required  
**Response:** 200 - Users list

### POST /api/users
**Summary:** Register new User (alternative endpoint)  
**Tags:** Users  
**Request Body:**
```json
{
  "email": "string",
  "password": "string"
}
```
**Response:** 200 - Created User

---

## Profile

### GET /api/profiles/:userId
**Summary:** Get user profile information by user id  
**Tags:** Profile  
**Authentication:** JWT required  
**Path Parameters:**
- `userId` (uuid, required) - User ID

**Response:** 200 - User Profile
```json
{
  "id": "uuid",
  "email": "string",
  "firstName": "string",
  "lastName": "string",
  "companyName": "string",
  "jobPosition": "string",
  "phoneNumber": "string",
  "country": "string",
  "address": "string",
  "linkedinUrl": "string",
  "about": "string",
  "campaignContext": "string",
  "registeredAt": "date"
}
```

### PATCH /api/profiles/:userId
**Summary:** Update user profile information  
**Tags:** Profile  
**Authentication:** JWT required  
**Path Parameters:**
- `userId` (uuid, required) - User ID

**Request Body:** Partial user profile data  
**Response:** 200 - Updated profile

### POST /api/profiles/:userId/avatar
**Summary:** Set user avatar  
**Tags:** Profile  
**Authentication:** JWT required  
**Path Parameters:**
- `userId` (uuid, required) - User ID

**Body:** `multipart/form-data` with avatar image file  
**Response:** 200
```json
{
  "message": "Avatar added!"
}
```

### DELETE /api/profiles/:userId/avatar
**Summary:** Delete user avatar  
**Tags:** Profile  
**Authentication:** JWT required  
**Path Parameters:**
- `userId` (uuid, required) - User ID

**Response:** 200
```json
{
  "message": "Avatar deleted!"
}
```

---

## Agents

### POST /api/agents
**Summary:** Create a new agent  
**Tags:** Agents  
**Authentication:** JWT required  
**Feature Access:** AGENT_PERSONA  
**Request Body:**
```json
{
  "name": "string",
  "email": "string",
  "title": "string",
  "country": "string",
  "city": "string",
  "biography": "string",
  "feedback": "string",
  "tone": "number"
}
```
**Response:** 201 - Created agent

### GET /api/agents/:id
**Summary:** Get an agent by ID  
**Tags:** Agents  
**Authentication:** JWT required  
**Path Parameters:**
- `id` (uuid, required) - Agent ID

**Response:** 200 - Agent details

### PUT /api/agents/:id
**Summary:** Update an existing agent  
**Tags:** Agents  
**Authentication:** JWT required  
**Path Parameters:**
- `id` (uuid, required) - Agent ID

**Request Body:** Partial agent data  
**Response:** 200 - Updated agent

### DELETE /api/agents/:id
**Summary:** Delete an agent by ID  
**Tags:** Agents  
**Authentication:** JWT required  
**Path Parameters:**
- `id` (uuid, required) - Agent ID

**Response:** 204 - Agent deleted

### GET /api/agents/users/me
**Summary:** Get all agents by authenticated user  
**Tags:** Agents  
**Authentication:** JWT required  
**Response:** 200 - List of agents

### GET /api/agents/users/:userId
**Summary:** Get all agents by user ID  
**Tags:** Agents  
**Authentication:** JWT required  
**Path Parameters:**
- `userId` (uuid, required) - User ID

**Response:** 200 - List of agents

### DELETE /api/agents/users/me
**Summary:** Delete all agents by authenticated user  
**Tags:** Agents  
**Authentication:** JWT required  
**Response:** 204 - Agents deleted

### DELETE /api/agents/users/:userId
**Summary:** Delete all agents by user ID  
**Tags:** Agents  
**Authentication:** JWT required  
**Path Parameters:**
- `userId` (uuid, required) - User ID

**Response:** 204 - Agents deleted

---

## Campaigns

### POST /api/campaigns
**Summary:** Create campaign  
**Tags:** Campaign  
**Authentication:** JWT required  
**Feature Access:** CAMPAIGN_KEYS  
**Request Body:**
```json
{
  "name": "string",
  "platforms": ["SMS", "Facebook", "Instagram"],
  "description": "string"
}
```
**Response:** 200 - Created campaign

### GET /api/campaigns/me
**Summary:** Get user campaigns  
**Tags:** Campaign  
**Authentication:** JWT required  
**Response:** 200 - User campaigns

### GET /api/campaigns/me/:campaignId
**Summary:** Get user campaign by id  
**Tags:** Campaign  
**Authentication:** JWT required  
**Path Parameters:**
- `campaignId` (uuid, required) - Campaign ID

**Response:** 200 - Campaign details

### PATCH /api/campaigns/:campaignId
**Summary:** Update campaign  
**Tags:** Campaign  
**Authentication:** JWT required  
**Path Parameters:**
- `campaignId` (uuid, required) - Campaign ID

**Request Body:** Partial campaign data  
**Response:** 200 - Updated campaign

### DELETE /api/campaigns/:campaignId
**Summary:** Delete campaign by id  
**Tags:** Campaign  
**Authentication:** JWT required  
**Path Parameters:**
- `campaignId` (uuid, required) - Campaign ID

**Response:** 200
```json
{
  "deleted": true
}
```

### DELETE /api/campaigns/user/me
**Summary:** Delete all user campaigns  
**Tags:** Campaign  
**Authentication:** JWT required  
**Response:** 200 - All campaigns deleted

### POST /api/campaigns/:campaignId/:status
**Summary:** Change campaign status  
**Tags:** Campaign  
**Authentication:** JWT required  
**Path Parameters:**
- `campaignId` (uuid, required) - Campaign ID
- `status` (string, required) - Status: `new`, `active`, `stop`, `close`

**Response:** 200 - Status updated

### POST /api/campaigns/:campaignId/agent/:agentId/assign
**Summary:** Assign agent to campaign  
**Tags:** Campaign  
**Authentication:** JWT required  
**Path Parameters:**
- `campaignId` (uuid, required) - Campaign ID
- `agentId` (uuid, required) - Agent ID

**Response:** 200 - Agent assigned

### DELETE /api/campaigns/:campaignId/agent
**Summary:** Remove agent from campaign  
**Tags:** Campaign  
**Authentication:** JWT required  
**Path Parameters:**
- `campaignId` (uuid, required) - Campaign ID

**Response:** 200 - Agent removed

### GET /api/campaigns/:campaignId/initialMessageGenerate
**Summary:** Generate initial message for campaign  
**Tags:** Campaign  
**Authentication:** JWT required  
**Path Parameters:**
- `campaignId` (uuid, required) - Campaign ID

**Response:** 200 - Generated message text

### GET /api/campaigns/facebookLeads/me
**Summary:** Retrieve Facebook leads associated with the current user  
**Tags:** Campaign  
**Authentication:** JWT required  
**Response:** 200 - List of Facebook leads
```json
[
  {
    "facebookAdName": "string",
    "facebookAdId": "string",
    "facebookAdDescription": "string",
    "facebookFormLeadId": "string",
    "campaignName": "string",
    "campaignId": "uuid",
    "leadCount": 0
  }
]
```

---

## Leads

### GET /api/leads/:customerId
**Summary:** Get leads by customer ID  
**Tags:** Leads  
**Authentication:** JWT required  
**Path Parameters:**
- `customerId` (uuid, required) - Customer ID

**Response:** 200 - List of leads with tags

### DELETE /api/leads/:leadId
**Summary:** Delete lead by ID  
**Tags:** Leads  
**Authentication:** JWT required  
**Path Parameters:**
- `leadId` (uuid, required) - Lead ID

**Response:** 200 - Lead deleted

---

## Chats

### GET /api/chats/campaign/:campaignId
**Summary:** Get all chats for a campaign  
**Tags:** Chats  
**Authentication:** JWT required  
**Path Parameters:**
- `campaignId` (uuid, required) - Campaign ID

**Response:** 200
```json
{
  "chats": [],
  "campaign": {}
}
```

### GET /api/chats/me
**Summary:** Get authenticated user's chats  
**Tags:** Chats  
**Authentication:** JWT required  
**Query Parameters:**
- `filterBy` (string, optional) - Filter field
- `value` (string, optional) - Filter value
- `campaignId` (uuid, optional) - Campaign ID
- `startDate` (string, optional) - Start date
- `endDate` (string, optional) - End date

**Response:** 200 - List of chats

### GET /api/chats/:chatId
**Summary:** Get chat by id  
**Tags:** Chats  
**Authentication:** JWT required  
**Path Parameters:**
- `chatId` (uuid, required) - Chat ID

**Response:** 200
```json
{
  "chat": {},
  "messages": []
}
```

### GET /api/chats/:chatId/summary
**Summary:** Get chat summary  
**Tags:** Chats  
**Authentication:** JWT required  
**Path Parameters:**
- `chatId` (uuid, required) - Chat ID

**Response:** 200
```json
{
  "summary": "string"
}
```

### POST /api/chats/:chatId/change-control
**Summary:** Change control of a chat  
**Tags:** Chats  
**Authentication:** JWT required  
**Path Parameters:**
- `chatId` (uuid, required) - Chat ID

**Request Body:**
```json
{
  "control": "BOT | MANAGER"
}
```
**Response:** 200 - Updated chat

### POST /api/chats/:chatId/read
**Summary:** Mark chat as read  
**Tags:** Chats  
**Authentication:** JWT required  
**Path Parameters:**
- `chatId` (uuid, required) - Chat ID

**Response:** 200
```json
{
  "message": "Chat read status updated successfully"
}
```

---

## Tags

Documentation available in routes/tags.js

---

## Stats

### GET /api/stats/conversationalLeads/users/:userId
**Summary:** Get user Conversational Leads Stats  
**Tags:** Stats  
**Authentication:** JWT required  
**Path Parameters:**
- `userId` (uuid, required) - User ID

**Query Parameters:**
- `start` (string, required) - Start date
- `end` (string, required) - End date
- `group` (string, optional) - Group by (day, month, year), default is day

**Response:** 200 - Conversational leads statistics

### GET /api/stats/analytics/users/:userId
**Summary:** Retrieve user's analytics statistics  
**Tags:** Stats  
**Path Parameters:**
- `userId` (uuid, required) - User ID

**Query Parameters:**
- `startDate` (string, required) - Start date
- `endDate` (string, required) - End date
- `type` (string, optional) - Group by (minute, hour, day, week, month, year), default is day

**Response:** 200 - Analytics statistics
```json
{
  "leads": 3,
  "conversationStarted": 3,
  "replies": 3,
  "meetingsBooked": 0,
  "graphData": [],
  "services": {
    "meta": {},
    "sms": {},
    "astreaux": {}
  }
}
```

### GET /api/stats/dashboard/users/:userId
**Summary:** Retrieve user's dashboard statistics  
**Tags:** Stats  
**Path Parameters:**
- `userId` (uuid, required) - User ID

**Query Parameters:**
- `startDate` (string, required) - Start date
- `endDate` (string, required) - End date
- `type` (string, optional) - Group by (day, week, month, year), default is day

**Response:** 200 - Dashboard statistics
```json
{
  "leads": 3,
  "totalLeads": 3,
  "reach": {
    "value": 144
  },
  "warmLeads": {
    "value": 0
  },
  "conversation": {
    "value": 3,
    "prevValue": 0,
    "changeRate": 0
  },
  "replies": {
    "value": 3,
    "prevValue": 0,
    "changeRate": 0
  },
  "graphData": []
}
```

---

## Subscriptions

### POST /api/subscriptions
**Summary:** Create a subscription for the authenticated user  
**Tags:** Subscriptions  
**Authentication:** JWT required  
**Request Body:**
```json
{
  "subscriptionPlanId": "uuid"
}
```
**Response:** 200 - Created subscription

### POST /api/subscriptions/update
**Summary:** Update a subscription for the authenticated user  
**Tags:** Subscriptions  
**Authentication:** JWT required  
**Request Body:**
```json
{
  "subscriptionPlanId": "uuid"
}
```
**Response:** 200 - Updated subscription

### DELETE /api/subscriptions
**Summary:** Cancel the authenticated user's subscription  
**Tags:** Subscriptions  
**Authentication:** JWT required  
**Response:** 204 - Successfully canceled

### DELETE /api/subscriptions/user/:userId
**Summary:** Cancel a specific user's subscription by user ID  
**Tags:** Subscriptions  
**Authentication:** JWT required  
**Path Parameters:**
- `userId` (uuid, required) - User ID

**Response:** 204 - Successfully canceled

### POST /api/subscriptions/webhook
**Summary:** Handle Stripe webhook events for subscriptions  
**Tags:** Subscriptions  
**Request Body:** Stripe webhook event  
**Response:** 200 - Successfully handled

---

## Subscription Plans

### GET /api/subscriptions/plans
**Summary:** Get all subscription plans  
**Tags:** SubscriptionPlan  
**Authentication:** JWT required  
**Query Parameters:**
- `interval` (string, optional) - Filter by interval (month, year)

**Response:** 200 - List of subscription plans

### POST /api/subscriptions/plans
**Summary:** Create a new subscription plan (Admin only)  
**Tags:** SubscriptionPlan  
**Authentication:** JWT required (Admin)  
**Request Body:**
```json
{
  "name": "string",
  "description": "string",
  "price": "number",
  "interval": "string",
  "trialPeriodDays": "number",
  "isTrialPeriodAllowed": "boolean"
}
```
**Response:** 200 - Created subscription plan

### PUT /api/subscriptions/plans/:id
**Summary:** Update a subscription plan (Admin only)  
**Tags:** SubscriptionPlan  
**Authentication:** JWT required (Admin)  
**Path Parameters:**
- `id` (uuid, required) - Subscription plan ID

**Request Body:** Partial subscription plan data  
**Response:** 200 - Updated subscription plan

### DELETE /api/subscriptions/plans/:id
**Summary:** Delete a subscription plan (Admin only)  
**Tags:** SubscriptionPlan  
**Authentication:** JWT required (Admin)  
**Path Parameters:**
- `id` (uuid, required) - Subscription plan ID

**Response:** 200 - Deleted

---

## Payment Methods

### GET /api/payments/methods/me
**Summary:** Retrieve all payment methods for the authenticated user  
**Tags:** Payments  
**Authentication:** JWT required  
**Response:** 200 - List of payment methods
```json
[
  {
    "id": "uuid",
    "stripePaymentMethodId": "string",
    "number": "string",
    "expMonth": "string",
    "expYear": "string",
    "isDefault": true,
    "name": "string"
  }
]
```

### POST /api/payments/methods
**Summary:** Add a new payment method for the authenticated user  
**Tags:** Payments  
**Authentication:** JWT required  
**Request Body:**
```json
{
  "stripePaymentMethodId": "string",
  "isDefault": true,
  "name": "string"
}
```
**Response:** 200 - OK

### POST /api/payments/methods/primary
**Summary:** Set a payment method as the primary  
**Tags:** Payments  
**Authentication:** JWT required  
**Request Body:**
```json
{
  "stripePaymentMethodId": "string"
}
```
**Response:** 200 - OK

### DELETE /api/payments/methods/:stripePaymentMethodId
**Summary:** Delete a payment method  
**Tags:** Payments  
**Authentication:** JWT required  
**Path Parameters:**
- `stripePaymentMethodId` (string, required) - Stripe payment method ID

**Response:** 204 - Successfully deleted

---

## Phone Numbers

### GET /api/phone-numbers
**Summary:** Get available phone numbers  
**Response:** 200 - List of available phone numbers

### POST /api/phone-numbers
**Summary:** Purchase and assign phone number to campaign  
**Request Body:**
```json
{
  "number": "string",
  "campaignId": "uuid"
}
```
**Response:** 200 - Success

---

## Facebook Integration

Documentation available in routes/facebook.js

---

## Calendly Integration

Documentation available in routes/calendly.js

---

## HubSpot Integration

Documentation available in routes/hubspot.js

---

## Feedbacks

Documentation available in routes/feedbacks.js

---

## Error Responses

All endpoints may return the following error responses:

### 400 Bad Request
```json
{
  "error": "Error message describing what went wrong"
}
```

### 401 Unauthorized
```json
{
  "key": "error.login-or-password",
  "message": "No such user or password is invalid"
}
```

### 403 Forbidden
```json
{
  "message": "Access to feature denied"
}
```

### 404 Not Found
```json
{
  "error": "Resource not found"
}
```

### 500 Internal Server Error
```json
{
  "error": "Server error message"
}
```

---

## Authentication

Most endpoints require JWT authentication. Include the JWT token in the Authorization header:

```
Authorization: Bearer <your_jwt_token>
```

To obtain a token:
1. Register a new user via `/api/register`
2. Login via `/api/login`
3. Use the returned `accessToken` in subsequent requests
4. Refresh the token using `/api/auth-token-refresh` when it expires

---

## Swagger Documentation

Interactive API documentation is available when running the server:

- **Swagger UI:** http://localhost:3001/api-docs
- **Swagger Config:** http://localhost:3001/api-docs.json

---

## WebSocket Events

This API also supports WebSocket connections via Socket.io at `/socket.io` for real-time features like:
- Chat messages
- Lead notifications
- Campaign updates

Refer to `services/sockets/` for WebSocket event documentation.

---

## Rate Limiting

Rate limiting is implemented for security. Excessive requests may result in temporary blocking.

---

## Pagination

Some list endpoints support pagination through query parameters:
- `page` (number) - Page number (default: 1)
- `limit` (number) - Items per page (default: 20)

---

## Date Formats

All dates should be in ISO 8601 format: `YYYY-MM-DDTHH:mm:ss.sssZ`

Example: `2024-10-13T10:30:00.000Z`

---

## Support

For API support or questions, please contact the development team.

---

**Last Updated:** October 2024  
**API Version:** 1.0.0

