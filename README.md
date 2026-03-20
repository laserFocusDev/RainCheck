# RainCheck — AI-Powered Parametric Insurance for Food Delivery Gig Workers
> Automatic income protection for Swiggy & Zomato delivery partners during weather disruptions, app downtime or government restrictions or curfews — no claims, no paperwork, instant payouts.

## Problem Statement
India's 5M+ food delivery gig workers earn entirely on a per-order basis. When heavy rain hits or when a curfew is ordered or even when the app is disrupted, orders drop and riders are forced off roads — but their expenses don't pause. There's no sick pay, no income protection, and no employer safety net.

**The core problem:**
- No direct income data exists to file a traditional insurance claim
- Income loss is driven by multiple unpredictable disruptions — heavy rain, government alerts, and app outages during peak hours.
- Existing insurance products are monthly, expensive, and claims-heavy — designed for salaried workers, not gig earners
- Workers lose ₹300–₹800 on a single bad evening, with no recourse

---

## Target Persona & Scenario

**Persona:** Ravi, 28, Zomato delivery partner in Chennai. Earns ₹600–₹900/day, primarily between 7–10 PM (dinner rush). No fixed salary. Supports a family of three.

**Scenario:**
> It's a Tuesday evening. The IMD issues a Red Alert. By 7:30 PM, rainfall exceeds 30mm/hour. Orders drop, and riding becomes unsafe. On other days, similar losses happen due to sudden platform outages or local restrictions during peak hours. Ravi loses his entire evening income: ₹500–₹700 gone.

**With RainCheck:**
> Ravi subscribed for ₹79 this week. By 8:15 PM, the system detects the rainfall threshold has been crossed. No action required from Ravi. By 8:30 PM, ₹500 is credited to his UPI account automatically.

---

## 💡 Solution Overview
**RainCheck** is a weekly subscription-based parametric insurance product for Swiggy/Zomato delivery partners.

- Workers subscribe for **₹79/week** via a mobile app
- The system continuously monitors disruption signals — weather data (OpenWeather/IMD), government alerts, and platform availability
- When predefined conditions are met, payouts are triggered automatically — no claims, no verification, no delays
- Payouts are sent directly to the worker's **UPI ID within 30 minutes**

The parametric model removes the biggest barriers in gig worker insurance: income proof and claims processing.

---

## Workflow

```
1. SIGNUP
   Worker downloads app → enters phone + UPI ID → pays ₹79/week via UPI/Razorpay

2. MONITORING
   Backend polls multiple disruption sources every 15 minutes:
   - Weather data (OpenWeather API)
   - Government alerts (IMD by PIN code)
   - Platform availability signals (API/status indicators)

3. TRIGGER EVALUATION
   Condition met? (rainfall / alert / platform outage during peak hours)
   → Mark payout event → Log city, time, trigger type

4. PAYOUT
   Razorpay/UPI payout API called → ₹500 or ₹300 credited to worker's account
   Push notification sent: "₹500 credited. Stay safe tonight."

5. LOGGING
   Event stored in MongoDB → used for fraud detection, anomaly detection, and trigger validation
```

---

## Weekly Premium Model

Plan: Weekly Basic 
Price: ₹79/week 
Coverage Period: Mon–Sun, 6 PM–11 PM

**Why weekly (not monthly)?**
- Matches irregular, day-to-day earnings of delivery workers
- Allows flexible opt-in during high-risk periods (e.g., monsoon, alerts)
- Lower commitment reduces drop-off; easier to re-subscribe

**Payout Limits:**
- Maximum **2 payouts per week** per subscriber
- Weekly payout cap: ₹1,000
- 7-day waiting period after first subscription (fraud prevention)

**Fraud Resistance:**
- 7-day waiting period after initial subscription to prevent last-minute signups before known disruptions
- Pre-activation cutoff — coverage valid only if subscription is active before peak risk window (e.g., before 4 PM)
- Device + UPI linkage to limit multiple accounts per user/device
- Zone consistency checks — payouts only if disruption occurs in the user’s typical working area
- Multi-source trigger validation — payouts triggered only when disruptions are confirmed across reliable signals (weather, alerts, platform status)
- Weekly payout caps (max 2 events, ₹1,000 limit) to control financial exposure
- Cooldown period after payout to prevent rapid repeated claims

---

## Parametric Triggers

Payouts are based on **objective, verifiable conditions** — not subjective claims.

### Primary Trigger — Rainfall Intensity
| Condition | Threshold | Payout |
|-----------|-----------|--------|
| Rainfall during peak delivery hours | > 25 mm/hour between 7–10 PM | ₹500 |

### Secondary Trigger — Government Alert
| Condition | Alert Level | Payout |
|-----------|-------------|--------|
| IMD weather alert active in subscriber's city | Orange or Red Alert | ₹300 |

### Tertiary Trigger — Platform Disruption
| Condition | Alert Level | Payout |
|-----------|-------------|--------|
| Verified platform outage during peak hours | > 30 minutes between 7–10 PM | ₹300 |

> Multiple triggers can activate in the same event (e.g., heavy rain + alert + outage), subject to weekly payout limits.

**Why parametric?**
- No income proof required — triggers are based on external disruption signals, not order history
- No claims process — system evaluates and pays automatically
- Platform-independent — works without requiring Swiggy/Zomato integration
- Fast — payouts within 30 minutes of trigger event
- Auditable — every payout is tied to logged, verifiable disruption data

---

## AI/ML Integration

AI is used for optimization and risk management — not as a core dependency.

Module: Risk Prediction
- Models probability of income disruption based on weather, alerts, and platform instability patterns across cities/zones
- Lightweight regression model using historical weather + event data

Module: Threshold Optimization
- Dynamically adjusts trigger thresholds (rainfall, disruption duration) per city to balance payouts vs sustainability
- Offline model, updated periodically

Module: Fraud Detection
- Flags anomalies — multiple accounts per device, location mismatches, suspicious timing patterns before disruptions
- Rule-based + anomaly detection on event logs

> No LLMs, no black boxes. These are interpretable, maintainable models.

---

## 📱 Platform Choice: Mobile App

**Why mobile over web?**

- Delivery partners are **entirely mobile-first** — no laptops, no desktops
- UPI-native payment collection is seamless on mobile
- **Push notifications** are the primary communication channel for payouts
- App can request **location permissions** for precise zone-based trigger evaluation
- Supports offline-first caching for low-connectivity areas

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React Native (iOS + Android from single codebase) |
| Backend | Node.js with Express |
| Database | MongoDB (flexible schema for weather events + user records) |
| Disruption Data | OpenWeather API + IMD alerts + platform status signals |
| Payments | Razorpay Payouts API (UPI disbursement) |
| AI/ML | Python (scikit-learn, pandas) — separate microservice |
| Hosting | AWS / Railway (MVP) |
| Notifications | Firebase Cloud Messaging (FCM) |

---

## 🗓️ Development Plan

**Phase 1 [March 4 – March 20]: Ideation & Research (Weeks 1–2)**
- Problem validation: income loss due to weather, government alerts, and platform disruptions
- Defined parametric insurance model (multi-disruption triggers)
- Researched data sources: OpenWeather, IMD alerts, platform status signals
- Designed system architecture and payout logic
- Identified fraud risks and mitigation strategies

**Phase 2 [March 21 – April 4]: Core Build (Weeks 3–4)**
- React Native app: signup, UPI input, subscription flow
- Backend setup: user + subscription APIs
- MongoDB schema: users, subscriptions, disruption event logs
- Integration of weather + IMD alert data
- Basic disruption monitoring and trigger evaluation logic

**Phase 3 [April 5 – April 17]: Automation & Optimisation (Weeks 5–6)**
- Platform disruption signal integration (simulated or real)
- Razorpay payout integration (or mocked for demo)
- Push notifications (FCM)
- Fraud prevention: waiting period, pre-activation cutoff, zone checks
- Admin dashboard (logs, payouts, anomalies)
- Testing across multiple scenarios/cities

---

## Key Challenges & Mitigation

| Challenge | Mitigation |
|-----------|-----------|
| No access to worker income data | Parametric model bypasses this — triggers are based on objective disruption signals, not income |
| Fraud risk (fake accounts, gaming alerts) | 7-day waiting period + device fingerprinting + zone validation |
| Overpayment / financial exposure | Weekly payout cap (₹1,000) + max 2 events/week |
| Disruption signal reliability (weather, alerts, platform status) | Multi-source validation with fallback logic and cross-checking before payout |
| Platform disruption detection ambiguity | Use verified signals (API/status indicators + anomaly patterns) with threshold-based validation |
| Worker trust / app adoption | Simple onboarding, vernacular UI (Tamil, Hindi), WhatsApp-based support |

---

## Future Scope

- **Platform partnerships** with Swiggy/Zomato for direct rider onboarding and verified location data
- **Personalized premium pricing** based on city, delivery zone risk, and subscription history
- **Expand to other gig sectors** — auto-rickshaw drivers, construction daily-wage workers, street vendors
- **IRDAI sandbox registration** for formal insurance licensing
- **Employer-sponsored subscriptions** where platforms subsidize premiums as a worker benefit

---

*Built for India's 5 million gig workers who keep the economy moving, rain or shine.*


****UPDATE
### Adversarial Defense & Anti-Spoofing Strategy

#### 1. Differentiation: Real Worker vs Spoofed Actor

RainShield does not rely on GPS alone. Instead, it uses **behavioral validation through multi-signal correlation**.

A genuine stranded delivery partner exhibits:

* Movement patterns before disruption (active delivery routes)
* Gradual slowdown due to weather, not sudden static location
* App interaction signals (order accept/reject patterns)
* Network instability consistent with heavy rainfall

In contrast, spoofed actors typically show:

* Sudden teleportation into high-risk zones
* No prior delivery movement history
* Stable network signals despite claimed severe weather
* Identical patterns across multiple users (syndicate behavior)

Our AI model flags inconsistencies between **location, motion, and behavioral signals** to identify fraud.

---

#### 2. Data Signals Beyond GPS

To detect coordinated fraud, RainShield analyzes:

* **Motion Sensor Data (Accelerometer/Gyroscope):**
  Real riders show continuous micro-movements; spoofers appear stationary.

* **Delivery Activity Logs:**
  Order pickups, drop-offs, and route continuity from platform APIs.

* **Network Quality Metrics:**
  Signal strength, packet loss, latency spikes during storms.

* **Device Fingerprinting:**
  Detects emulator usage or repeated device reuse across accounts.

* **Geospatial Consistency Checks:**
  Verifies if movement paths align with real road networks.

* **Cluster Detection (AI Model):**
  Identifies groups of users triggering payouts simultaneously with similar patterns—indicative of coordinated fraud.

---

#### 3. UX Balance: Protecting Honest Workers

RainShield avoids harsh claim rejection. Instead, it introduces a **tiered verification flow**:

* **Low Risk:** Instant payout (no friction)
* **Medium Risk:** Soft verification (passive checks like motion + network)
* **High Risk:** Minimal user input required:

  * Quick in-app confirmation
  * Optional live photo or short video proof

If a claim is flagged incorrectly:

* Workers can re-verify within minutes
* No permanent penalties applied
* Trust score improves over time for consistent honest behavior

This ensures fraud prevention without disrupting genuine workers during critical earning periods.

---

RainShield shifts from **location-based trust** to **behavior-based trust**, making large-scale coordinated spoofing economically and technically infeasible.
