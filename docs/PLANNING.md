# PLANNING.md

# Membership Subscription & Advertising Platform

**Status:** Proposed / Deferred  
**Project:** Indonesian Software Engineering Community  
**Priority:** Future Development  
**Activation:** Based on actual user demand

> **Important:** Membership subscription and the advertising platform are not part of the initial MVP. These features will only be considered after the community has established an active user base and members begin expressing concerns or requesting an ad-free experience.

---

## 1. Overview

This document describes the future monetization strategy for the community platform through two complementary systems:

1. **Membership Subscription:** A paid membership that provides an ad-free experience and additional personal productivity features.
2. **Advertising Platform:** A self-service advertising system that allows companies, organizations, and advertisers to promote relevant products and services to the developer community.

The objective is to establish sustainable revenue without compromising community accessibility, discussion quality, privacy, or user trust.

The community must remain useful and accessible even to members who never purchase a subscription.

## 2. Product Principles

- Core community participation must remain free.
- Members must not pay to create discussions, reply, vote, or access ordinary public discussions.
- Paid membership provides convenience and additional functionality, not privileged influence.
- Sponsored content must always be clearly labelled.
- Advertisers cannot purchase votes, discussion rankings, moderation outcomes, or undisclosed endorsements.
- Member personal data must never be sold to advertisers.
- Advertising should prioritize contextual relevance rather than invasive personal profiling.
- Ads must not compromise readability, accessibility, performance, or reliability.
- The platform retains full control over advertiser approval and campaign moderation.

---

## 3. Activation Conditions

Monetization development must not begin simply because the platform has launched.

The team should first observe real community behavior and collect feedback.

### Signals to Start Monetization Discovery

- Members repeatedly complain about advertising frequency or placement.
- Members explicitly request an ad-free subscription.
- Returning visitors and member engagement show consistent growth.
- The platform has enough traffic to measure actual advertising performance.
- Relevant companies express interest in sponsorship or advertising.
- The team has sufficient moderation capacity to review advertiser content.

### Suggested Readiness Indicators

These are initial planning guidelines, not mandatory thresholds.

| Metric                  |                        Suggested Target |
| ----------------------- | --------------------------------------: |
| Monthly Active Members  |                                    300+ |
| Weekly Active Members   |                                    100+ |
| Returning Visitor Trend |                    Stable for 6-8 weeks |
| Organic Discussions     |              Consistent weekly activity |
| Ad-Free Requests        | Repeated feedback from multiple members |
| Potential Advertisers   |                       3+ credible leads |

A smaller community may still conduct a limited validation pilot if member requests are clear and repeated.

### Important Consideration

A member complaining about advertisements does not automatically mean they are willing to pay.

Before introducing subscriptions:

1. Review advertising frequency.
2. Improve irrelevant or disruptive placements.
3. Evaluate whether advertising formats are affecting usability.
4. Interview members requesting an ad-free experience.
5. Validate willingness to pay.

The subscription should solve a genuine user problem rather than compensate for deliberately poor advertising.

---

# 4. Development Roadmap

## Phase 0: Community First

**Goal:** Establish a useful and active community.

Initial development focuses exclusively on the core community experience.

### Scope

- Public discussion browsing.
- Member registration and authentication.
- Discussion creation and replies.
- Voting and bookmarking.
- Categories and tags.
- Search functionality.
- Member profiles.
- Reporting and moderation.
- SEO-friendly public pages.
- Privacy-conscious analytics.
- Operational monitoring.

### Restrictions

- No subscription billing.
- No advertiser self-service.
- No complex advertising infrastructure.
- No intrusive advertising formats.

### Exit Criteria

- Recurring members are established.
- Useful discussions are being published regularly.
- Engagement can be measured.
- Moderation and support workflows are operational.

---

## Phase 1: Advertising Feedback & Evaluation

**Trigger:** Advertisements have been introduced carefully, and members begin providing feedback or requesting an ad-free experience.

**Goal:** Understand the advertising problem before building a paid solution.

### Tasks

- Collect and categorize member feedback.
- Measure ad frequency and placement performance.
- Identify disruptive or irrelevant advertising formats.
- Monitor fill rate, eCPM, invalid traffic, and net revenue.
- Evaluate advertising impact on page performance.
- Interview members requesting an ad-free option.
- Determine whether members prefer fewer ads or a completely ad-free experience.

### Deliverables

- Advertising Experience Review.
- Member Feedback Summary.
- Initial Willingness-to-Pay Assessment.
- Membership Go/No-Go Decision.

---

## Phase 2: Ad-Free Membership MVP

**Trigger:** There is clear evidence that members want an ad-free experience and are willing to pay for it.

**Goal:** Introduce a simple paid membership.

### Initial Pricing Proposal

| Package   | Monthly Price | Annual Price |
| --------- | ------------: | -----------: |
| Free      |           Rp0 |          Rp0 |
| Supporter |      Rp15.000 |    Rp150.000 |

These prices are initial hypotheses and must be validated before launch.

The first release should contain only one paid membership tier.

### Supporter Benefits

- Ad-free display experience.
- Supporter profile badge.
- Supporter membership status.
- Direct contribution to community sustainability.

### Potential Future Pro Benefits

Only introduce a higher tier if actual member demand justifies it.

| Feature                       | Supporter |   Pro    |
| ----------------------------- | :-------: | :------: |
| Remove display advertisements |    Yes    |   Yes    |
| Supporter badge               |    Yes    |   Yes    |
| Advanced search filters       |    No     |   Yes    |
| Bookmark folders              |    No     |   Yes    |
| Private bookmark notes        |    No     |   Yes    |
| Saved search alerts           |    No     |   Yes    |
| Export bookmark collections   |    No     |   Yes    |
| Custom feed controls          |   Basic   | Advanced |

Potential Pro pricing:

| Package | Monthly Price | Annual Price |
| ------- | ------------: | -----------: |
| Pro     |      Rp25.000 |    Rp250.000 |

### Ad-Free Definition

Membership removes eligible third-party display advertisements and platform-sold banner placements.

Membership does not automatically remove:

- Clearly labelled sponsored discussions.
- Sponsored job listings.
- Partner announcements.
- Other explicitly disclosed sponsored content.

These exclusions must be communicated before payment.

### Membership Features

- Subscription status management.
- Monthly and annual billing.
- Payment confirmation.
- Verified payment webhooks.
- Subscription renewal.
- Cancellation management.
- Failed-payment handling.
- Grace period management.
- Membership entitlement verification.
- Billing history.
- Administrative subscription management.

### Membership Non-Goals

- No paywalled public discussions.
- No paid voting weight.
- No paid search ranking.
- No preferential moderation.
- No guaranteed answers or technical support.
- No complicated loyalty or gamification system.

### Success Metrics

- Number of paying members.
- Free-to-paid conversion rate.
- Monthly Recurring Revenue (MRR).
- Subscription churn.
- Payment failure rate.
- Refund rate.
- Member satisfaction.
- Ad-free experience complaints.

---

## Phase 3: Managed Advertising & Sponsorship

**Trigger:** The community has established engagement and receives genuine advertiser interest.

**Goal:** Validate advertiser demand without building a complete advertising SaaS.

Initially, campaign management will be handled manually by administrators.

### Advertising Inventory

| Placement              | Description                                  |
| ---------------------- | -------------------------------------------- |
| Homepage Banner        | Display advertising on the homepage          |
| Category Banner        | Ads relevant to a specific category          |
| Sponsored Discussion   | Clearly labelled promotional discussion      |
| Job Advertisement      | Paid developer job listings                  |
| Newsletter Sponsorship | Sponsored placement in community newsletters |

### Initial Commercial Model

Start with fixed-price advertising packages.

Each campaign should define:

- Campaign duration.
- Advertising placement.
- Creative specifications.
- Target category or contextual placement.
- Campaign budget.
- Advertiser identity.
- Approval status.
- Basic impression and click reports.

### Advertiser Review

Advertisers must provide:

- Verifiable company or advertiser identity.
- Working destination URL.
- Clear product or service description.
- Compliant advertising creative.
- Agreement to advertising and privacy policies.

Reject:

- Scams and phishing.
- Malware and malicious downloads.
- Deceptive products or claims.
- Impersonation.
- Misleading advertisements.
- Promotions that request private member data.

---

## Phase 4: Advertising SaaS MVP

**Trigger:** Multiple advertisers have successfully run campaigns, and manual campaign management has become a measurable operational bottleneck.

**Goal:** Allow approved advertisers to manage their own campaigns.

### Advertiser Dashboard

| Feature             | Description                                             |
| ------------------- | ------------------------------------------------------- |
| Advertiser Account  | Company and advertiser profile                          |
| Campaign Management | Create, edit, pause, and manage campaigns               |
| Creative Management | Upload and preview advertisements                       |
| Placement Selection | Select available advertising inventory                  |
| Campaign Scheduling | Define start and end dates                              |
| Budget Management   | Set campaign budgets                                    |
| Campaign Analytics  | View impressions, clicks, and CTR                       |
| Billing History     | View payment and invoice history                        |
| Campaign Status     | Track pending, approved, active, and rejected campaigns |

### Administrator Dashboard

- Advertiser verification.
- Campaign approval and rejection.
- Creative moderation.
- Placement inventory management.
- Campaign suspension.
- Invalid traffic review.
- Billing support.
- Refund management.
- Administrative audit logs.

### Advertising Pricing Models

| Model       | Suitable Inventory                         | Priority |
| ----------- | ------------------------------------------ | -------- |
| Fixed Price | Sponsored discussion, job post, newsletter | First    |
| CPM         | Banner and display advertising             | Later    |
| CPC         | Selected banner campaigns                  | Later    |

Start with fixed-price campaigns.

Introduce CPM and CPC only after impression counting, click validation, reporting, and fraud prevention are reliable.

### Advertising SaaS Non-Goals

Do not implement these features in the first release:

- Real-Time Bidding (RTB).
- Programmatic advertising exchange.
- Cross-site tracking.
- Behavioral advertising profiles.
- Lookalike audiences.
- Automated campaign optimization.
- Complex attribution systems.
- Third-party advertiser API.

These capabilities introduce unnecessary complexity and privacy risks until there is sufficient advertiser demand.

---

## Phase 5: Advanced Advertising

Only consider after the self-service advertising platform has stable usage.

Potential improvements:

- Contextual targeting by category and discussion topic.
- Advertising frequency capping.
- Placement-level performance reports.
- Campaign scheduling.
- Consent-aware conversion tracking.
- Advertiser API.
- Advanced billing and reconciliation.
- Campaign recommendations based on aggregated, non-sensitive data.

---

# 5. Technical Architecture

Membership and advertising should remain modular and separate from the core community functionality.

These are logical modules and do not require separate microservices.

```text
apps/
  web/                         # SvelteKit
  api/                         # Hono

packages/
  shared/
  validators/
  database/
  config/

modules/
  membership/
    subscriptions
    entitlements
    billing
    webhook-processing

  advertising/
    advertisers
    campaigns
    creatives
    placements
    impressions
    clicks
    reporting
    moderation
```

## 5.1 Membership Data Model

Suggested entities:

- `plans`
- `subscriptions`
- `subscription_events`
- `payment_transactions`
- `member_entitlements`

### Requirements

- Verify payment provider webhook signatures.
- Make webhook processing idempotent.
- Never grant membership based only on frontend redirects.
- Track subscription state transitions.
- Maintain auditable payment and entitlement history.
- Never store raw payment card details.

## 5.2 Advertising Data Model

Suggested entities:

- `advertisers`
- `advertiser_members`
- `ad_campaigns`
- `ad_creatives`
- `ad_placements`
- `ad_impressions`
- `ad_clicks`
- `ad_daily_stats`
- `ad_moderation_events`

### Requirements

- Validate advertiser ownership for every campaign action.
- Separate advertiser permissions from community member permissions.
- Enforce campaign status and scheduling on the server.
- Validate destination URLs and uploaded creative files.
- Protect impression and click endpoints against abuse.
- Avoid unnecessary personal identifiers.
- Keep aggregated reporting separate from private account data.
- Maintain an audit trail for campaign and moderation actions.

## 5.3 Advertising Delivery

- Begin with server-controlled placement configuration.
- Deliver only approved and active campaigns.
- Check membership entitlements before rendering eligible display ads.
- Ensure shared CDN caching cannot expose one member's subscription state to another.
- Never cache personalized ad-free decisions in shared public responses.
- Provide graceful fallback when advertising services are unavailable.
- Lazy-load advertisements.
- Prevent ad scripts from blocking the main discussion experience.

---

# 6. Privacy, Security & Trust

- Publish clear membership and advertising terms.
- Explain exactly which advertisements membership removes.
- Never sell, rent, or disclose private member data to advertisers.
- Prefer contextual advertising.
- Minimize analytics data and retention periods.
- Implement appropriate consent controls for non-essential tracking.
- Restrict access to billing information.
- Maintain audit logs for payment, campaign, and moderation actions.
- Clearly label sponsored content.
- Allow members to report misleading or inappropriate advertisements.
- Provide advertisers with aggregated campaign reports, not individual member browsing histories.

---

# 7. Reliability & Operations

### Before Membership Launch

- Test successful payments.
- Test failed payments.
- Test subscription cancellation.
- Test renewal.
- Test refunds.
- Test duplicate and delayed webhooks.
- Test entitlement expiration.
- Test grace periods.
- Test subscription ownership and account changes.
- Ensure billing failures do not prevent ordinary community access.

### Before Advertising SaaS Launch

- Test campaign scheduling and time zones.
- Test budget exhaustion.
- Test campaign pausing.
- Test duplicate impression and click events.
- Test invalid traffic handling.
- Test creative upload validation.
- Test advertiser data isolation.
- Test reporting reconciliation against raw event data.
- Test campaign authorization.

### Operational Controls

- Monitor payment webhook failures.
- Monitor ad delivery errors and latency.
- Monitor impression and click anomalies.
- Maintain backups and recovery procedures.
- Provide a global advertising kill switch.
- Provide separate controls to disable individual advertisers or campaigns.

---

# 8. Risks & Mitigations

| Risk                                    | Mitigation                                             |
| --------------------------------------- | ------------------------------------------------------ |
| Members dislike advertisements          | Limit placements and validate ad-free demand           |
| Complaints do not convert to paid users | Improve ad experience before introducing subscriptions |
| Ads reduce page performance             | Lazy-load ads and monitor Core Web Vitals              |
| Low advertiser demand                   | Start with manual sponsorship                          |
| Invalid clicks and impressions          | Rate limits, anomaly detection, and manual review      |
| Sponsored content damages trust         | Clear labels and editorial control                     |
| Subscription billing errors             | Verified idempotent webhooks                           |
| Privacy concerns                        | Contextual targeting and data minimization             |
| Monetization distracts from community   | Enforce activation gates                               |

---

# 9. Decision Gates

Every phase requires a deliberate go/no-go decision.

| Gate | Question                                                   | Next Step                              |
| ---- | ---------------------------------------------------------- | -------------------------------------- |
| G0   | Does the community have recurring usage?                   | Measure advertising experience         |
| G1   | Are there repeated ad complaints or ad-free requests?      | Validate membership demand             |
| G2   | Will members pay for a clearly defined ad-free experience? | Build membership MVP                   |
| G3   | Are relevant advertisers interested?                       | Run managed sponsorship                |
| G4   | Has manual campaign management become a bottleneck?        | Build advertiser self-service          |
| G5   | Is campaign volume and tracking reliable?                  | Consider CPM/CPC and advanced features |

If a gate is not met, keep the corresponding feature deferred.

---

# 10. Future Implementation Checklist

This checklist is for future activation, not the initial MVP.

## Discovery

- [ ] Collect and categorize member advertising feedback.
- [ ] Measure advertising performance and actual net revenue.
- [ ] Interview members requesting ad-free access.
- [ ] Validate willingness to pay.
- [ ] Identify potential sponsors and advertisers.

## Membership MVP

- [ ] Confirm package benefits and exclusions.
- [ ] Validate pricing after fee and cost review.
- [ ] Select payment provider.
- [ ] Design subscription and entitlement data model.
- [ ] Implement verified payment webhooks.
- [ ] Implement membership management UI.
- [ ] Implement ad-free rendering rules.
- [ ] Test subscription lifecycle and edge cases.
- [ ] Publish membership and refund policies.

## Managed Sponsorship

- [ ] Define advertising placements.
- [ ] Define creative specifications.
- [ ] Publish advertiser guidelines.
- [ ] Create administrator campaign management.
- [ ] Implement impression and click measurement.
- [ ] Create basic campaign reports.
- [ ] Run a small, manually reviewed pilot.

## Advertising SaaS

- [ ] Validate repeated advertiser demand.
- [ ] Define advertiser roles and permissions.
- [ ] Build advertiser dashboard.
- [ ] Build campaign and creative management.
- [ ] Build budget and billing workflows.
- [ ] Build reporting and reconciliation.
- [ ] Add fraud and abuse controls.
- [ ] Run security and authorization tests.

---

# 11. Current Decision

**Do not implement membership subscriptions or the advertising SaaS in the initial community MVP.**

The immediate priority is to launch and grow the Indonesian software engineering community.

When the community has established users and members begin complaining about advertisements or requesting an ad-free option, follow this sequence:

1. Review and fix intrusive or irrelevant advertising placements.
2. Validate whether members are willing to pay for an ad-free experience.
3. Pilot a simple Supporter subscription.
4. Manage sponsorship campaigns manually.
5. Build advertiser self-service only when manual operations become a real bottleneck.

The community's usefulness and member trust are the assets that make both membership and advertising valuable.

**Protect those assets before optimizing revenue.**
