# Box Djua — Coûts industriels, composants et logistique

Consolidated in Docs on <date start="2026-11-02" />.

[Source conversation](https://chatgpt.com/c/6ae88b47-ed48-83ea-afd7-d62ef5680d51)

Engineering estimates from the source discussion; not supplier quotations. External source citation markers could not be transferred; consult the source chat for its references.

**For planning, budget about $180 per Djua box at 1,000 units, or $140 at 5,000 units, delivered to Kinshasa.** This includes manufacturing, enclosure, assembly, testing, packaging, transport, estimated import charges and a small reserve.

These are **engineering estimates informed by public component prices—not manufacturer or freight quotations.** One-time development and tooling costs are additional.

I reviewed your attached component list and the prototype/enclosure images.



| Cost in USD | 100 boxes | 1,000 boxes | 5,000 boxes |
|---|---:|---:|---:|
| Manufactured, assembled, tested and packed—per box | $171 | $118 | $93 |
| Delivered to Kinshasa, including estimated import charges and VAT—per box | $252 | $172 | $135 |
| **Budget per box, including 5% reserve** | **$264** | **$181** | **$142** |
| One-time engineering, validation and tooling allowance | $30,000 | $50,000 | $50,000 |
| **Total first-order budget, including one-time work** | **$56,400** | **$230,900** | **$758,000** |

The 100-unit estimate uses a modified standard enclosure. The 1,000- and 5,000-unit estimates include a custom moulded enclosure resembling your renders. Treat the recurring unit budgets as having roughly **±25% uncertainty** until quotations arrive.

**The industrial equivalents**

Several prototype components can retain the same underlying technology. Production mainly replaces separate development boards and hand wiring with an integrated PCB.

| Prototype component | Production candidate | Estimated allowance per box at 1,000 units |
|---|---|---:|
| ESP32 WROOM development board | ESP32-C3-WROOM-02 module mounted directly on Djua PCB | $2.30 |
| Four INA228 modules | Four INA228 ICs; INA238 is a possible lower-cost alternative after validation | $10.80 |
| External shunts | Four appropriately rated Kelvin-connected shunts, provisionally | $6.00 |
| NEO-8M GPS board | Quectel L76K GNSS module and antenna circuitry | $5.50* |
| A7670C cellular board | SIMCom A7670E regional variant | $10.00* |
| DS1307 RTC board | MCP7940N RTC with crystal and backup arrangement | $1.40 |
| Two XL4015 converters | Integrated regulated power supply and backup charging circuit | $8.50 |
| ZMPT101B + ACS712 | Engineered AC meter using ADE7953, current transformer and electrical isolation | $13.00 |
| XT60 connectors and loose wiring | Rated connector pairs, USB-C service port and short harnesses | $16.00 |
| Backup battery | Protected 18650-based pack with temperature sensing | $5.00 |
| LEDs and buzzer | PCB-mounted indicators, buzzer, button and tamper switch | $2.50 |

\*Antennas and SIM holder have a separate allowance.

For reference, public listings show ESP32-C3 modules around $2–$3 in volume and the specific INA228 part around $2.59–$2.97 at listed quantity tiers. Those prices support the component allowances, but availability and packaging vary. 

The A7670E supports additional LTE bands compared with the C variant. **Orange should validate the exact modem suffix, firmware, SIM and SMS operation before purchasing a batch.** 

The remaining factory cost covers the PCB, protection components, antennas, enclosure, assembly, programming, calibration, testing and packaging.

**What drives the logistics estimate**

I assumed finished devices shipped from China to Kinshasa by air, with a packed weight of **0.9 kg** and packaging measuring **26 × 20 × 10 cm**. These are provisional dimensions. Using a volumetric divisor of 5,000 gives a chargeable weight of **1.04 kg per box**; carriers can charge on volume rather than actual weight. 

The model uses:

- Freight allowances of approximately **$7–$12.50 per chargeable kilogram**, plus shipment fees.
- **10% provisional customs duty** and **3% other import levies allowance**.
- **16% import VAT** as a cash outflow.
- Insurance, clearance and local delivery allowances.

**The duty and levy figures are placeholders.** DGDA classification determines the applicable tariff; the published normal VAT rate is 16%. No solar-equipment exemption is assumed. 

The backup lithium battery also affects carrier acceptance, documentation and packaging. Its exact pack should have the appropriate UN38.3 documentation before shipment. 

**Three specifications could materially change the price**

1. **Measurement range:** this estimate assumes 12/24 V battery systems, PV sensing up to 60 V and selected current paths up to 30 A. It does not cover every solar installation. The INA228’s 85 V measurement capability does not establish the rating of the complete box. 
2. **Backup autonomy:** I allowed one protected 18650 cell. Keeping GPS and SMS running for several days could require a larger battery.
3. **Actual functions:** the estimate covers monitoring and telemetry. Adding MPPT charging, an inverter, remote load disconnection or a PAYGo locking circuit requires additional hardware.

Your list also specifies **four INA modules but only two external shunts**. The schematic needs to resolve that before the production BOM is finalised.

**My recommendation is to validate a standard-enclosure pilot first**, then commit to the curved custom enclosure once the electronics, backup runtime and field installation are stable. Technician installation, long site cables, SMS subscriptions and cloud operating costs remain separate.

The editable workbook contains the complete cost breakdown, component mappings, source links, assumptions and quotation checklist.



---

# Djua — Tarification commerciale proposée

Consolidated in Docs on <date start="2026-11-02" />.

[Source conversation](https://chatgpt.com/c/6ae88b47-ed48-83ea-afd7-d62ef5680d51)

Commercial proposals for validation, not accepted customer prices or verified profit forecasts.

**I would start with $299 per box + $6 per monitored installation per month**, paid by the solar operator. Orange would supply the SIM/SMS service, and installation would be quoted separately.

That is a **proposed price to test with Orange**, based on our estimated costs. We still need to validate their willingness to pay and the savings Djua delivers.

**1. Suggested prices**

All selling prices below are **before VAT**.

| Offer | Hardware price per box | Platform subscription | Condition |
|---|---:|---:|---|
| Paid pilot—100 boxes | **$399** | **$8/box/month** | Standard enclosure; agreed pilot objectives |
| Standard deployment—1,000 boxes | **$299** | **$6/box/month** | Committed order and annual subscription |
| Volume deployment—5,000 boxes | **$249** | **$5/box/month** | Firm purchase commitment and delivery schedule |

These prices use the earlier conservative costs, which include paid import VAT and a reserve. Any recoverable VAT would improve the economics; it should not be assumed available to finance production.

**2. What Djua earns**

| Per box | 100-unit pilot | 1,000-unit order | 5,000-unit order |
|---|---:|---:|---:|
| Hardware selling price | $399 | $299 | $249 |
| Estimated delivered cost, including reserve | $264 | $181 | $142 |
| **Hardware contribution** | **$135** | **$118** | **$107** |
| Contribution as % of selling price | 34% | 39% | 43% |

**Contribution is money left to cover development, salaries, sales and other overhead—not net profit.**

For example, selling **1,000 boxes at $299** produces approximately **$118,000 hardware contribution**. After the estimated **$50,000 one-time industrialization cost**, about **$68,000 remains**, before other business expenses.

The pilot needs separate treatment: selling 100 boxes at $399 generates only about $13,500 contribution against $30,000 of one-time development costs. I would therefore propose **around $20,000 in pilot engineering/cofunding**, with clear deliverables. If Orange does not fund that work, Djua needs to budget the shortfall as its own investment.

**3. What the monthly subscription should cover**

The subscription should pay for the operational service:

- Fleet monitoring, location and integrity alerts.
- Installation history and reports.
- Ticketing and intervention coordination.
- Diagnostics and assistance within defined usage limits.
- Platform operation, updates and standard support.

Only include features that are delivered and accepted. Advanced AI assistance can become a paid upgrade once its usage and support costs are measured.

At **1,000 active installations**, $6 generates **$6,000 monthly revenue**. If direct service costs were **$2 per installation per month**, that would leave **$4,000 monthly contribution**. The $2 is a planning assumption—not a verified operating cost.

**Keep connectivity separate initially.** Your telecom study estimates roughly 762 SMS segments per box monthly under its hourly reporting scenario:

| Hypothetical SMS price | Monthly SMS cost per box |
|---|---:|
| $0.001 | $0.76 |
| $0.005 | $3.81 |
| $0.01 | $7.62 |

Those are sensitivities, **not confirmed Orange rates**. A $6 subscription cannot absorb unlimited SMS at an unknown price.

**4. Alternative payment models**

Using the standard 1,000-unit offer:

| Model | Upfront per box | Monthly per box | Customer payment over 36 months* |
|---|---:|---:|---:|
| **Purchase + subscription—recommended** | $299 | $6 | $515 |
| Reduced upfront payment | $149 | $13 | $617 |
| Hardware included in subscription | $0 | $19 | $684 |

\*Excludes VAT, connectivity, installation and account setup.

The last two require a **36-month commitment and financing protections**. With no upfront hardware payment, Djua could need roughly **$231,000 to fund the first 1,000 boxes and industrialization**, before operating expenses. I would introduce leasing after securing financing and proving field reliability.

**5. The price must also work for Orange**

At **$299 + $6/month**, Orange spends **$515 over three years**, before connectivity and installation. Djua must deliver more than that through measurable benefits: avoided asset losses, fewer unnecessary visits, faster resolution and protected collections.

That equals approximately **$14.30 of monthly benefit per installation** just to recover the hardware and subscription cost.

For inexpensive kits, this may be too much. **Start with installations where the equipment value, outstanding payments and service costs justify the box.** Use the paid pilot to measure those benefits before committing to a broad rollout.

There are already free monitoring offerings for compatible hardware, such as Victron VRM. Djua’s pricing needs to reflect the value of its operator workflows and field outcomes. 

For the first commercial proposal, I would use **$299 + $6/month**, request a **70% hardware deposit**, invoice subscriptions quarterly in advance, and price integration, training and installation separately.

---

# Djua — Location de la box pendant le remboursement

Consolidated in Docs on <date start="2026-11-02" />.

[Source conversation](https://chatgpt.com/c/6ae88b47-ed48-83ea-afd7-d62ef5680d51)

Alternative to the purchase model. Proposal for validation; ownership, recovery, financing and connectivity terms remain to be negotiated.

**Yes—Djua could rent the box to Orange for the duration of the customer’s repayment period, then recover and reuse it.** That is a promising model because Orange pays while it needs to monitor and protect the financed kit.

There are two amounts to recover: **the hardware investment and the ongoing monitoring service.**

Your calculation is correct:

**$299 ÷ 36 months = $8.31/month for the hardware.**

Adding the proposed $6 monitoring subscription gives:

| Customer’s repayment period | Hardware recovery/month | Monitoring/month | Suggested combined fee |
|---|---:|---:|---:|
| 18 months | $16.61 | $6 | **$23/month** |
| 24 months | $12.46 | $6 | **$19/month** |
| 36 months | $8.31 | $6 | **$15/month** |

These are proposed prices before VAT, connectivity, installation and collection costs.

**How I would structure it**

- **Djua owns the box.**
- **Orange pays per monitored installation each month**, under an agreed contract duration.
- Installation and eventual collection are charged separately or included in a clearly priced deployment package.
- Once the household finishes paying, Orange can return the box for redeployment—or continue monitoring under an agreed extension.
- Early repayment, default, damage and an unrecovered box have agreed financial treatment.

**Orange’s payment to Djua should not stop automatically because the household stops paying Orange.** Otherwise, Djua finances the hardware while also taking the household’s repayment risk.

**What $15/month could earn**

Using our estimated **$181 hardware cost at 1,000 units**:

| Over a 36-month deployment | Amount per box |
|---|---:|
| Revenue: $15 × 36 | $540 |
| Hardware cost | −$181 |
| Illustrative service cost: $2 × 36 | −$72 |
| **Contribution before other costs** | **$287** |

The $2 monthly service cost is still an assumption and excludes connectivity. The $287 must also cover financing, development, sales, installation/collection if bundled, refurbishment and losses.

Under those assumptions, monthly contribution would recover the **hardware cost alone in roughly 14 months**. Djua would still need approximately **$181,000 upfront for 1,000 boxes**, plus industrialization and operating cash.

**Taking the box back improves the economics—but only if reuse works**

A returned box could generate revenue on another installation without buying an entirely new device. However, budget for:

- Removal and collection.
- Inspection, calibration and refurbishment.
- Battery or connector replacement.
- Reinstallation and time sitting unused.

I would treat that second deployment as potential upside until the pilot proves the box’s useful life and recovery cost.

**About the “lifetime fee”**

If you mean **a monthly fee throughout the repayment period**, yes. I would call it **“monitoring rental during repayment.”**

If you mean **one payment that includes monitoring forever**, I would avoid that while Djua continues paying hosting, support and maintenance costs.

**My preferred starting offer is $15 per installation per month for 36 months, with Djua retaining ownership and Orange providing connectivity.** Then test whether Orange’s avoided losses and service savings justify that total monthly cost. The pilot should measure both those savings and the cost of recovering a box.

---

# Box Djua — Glossaire des abréviations

Consolidated in Docs on <date start="2026-11-02" />.

[Source conversation](https://chatgpt.com/c/6ae88b47-ed48-83ea-afd7-d62ef5680d51)



| Abbreviation | Meaning | In the Djua box |
|---|---|---|
| **IoT** | Internet of Things | Connected devices that collect and transmit data |
| **PCB** | Printed Circuit Board | The board holding the electronic components |
| **IC** | Integrated Circuit | An electronic chip |
| **DC** | Direct Current | Electricity from solar panels and batteries |
| **AC** | Alternating Current | Electricity supplied by the inverter to household appliances |
| **PV** | Photovoltaic | Refers to the solar panels |
| **GPS** | Global Positioning System | Determines the box’s geographical position |
| **GNSS** | Global Navigation Satellite System | General term covering GPS and other satellite positioning systems |
| **GSM** | Global System for Mobile Communications | Cellular technology used for calls and SMS |
| **LTE** | Long-Term Evolution | A cellular technology commonly associated with 4G |
| **SMS** | Short Message Service | Text messages carrying Djua’s measurements |
| **SIM** | Subscriber Identity Module | The card connecting the box to Orange’s mobile network |
| **RTC** | Real-Time Clock | Keeps the date and time |
| **LED** | Light-Emitting Diode | Small indicator lights on the box |
| **MPPT** | Maximum Power Point Tracking | Technology that optimises power extraction from solar panels |
| **BOM** | Bill of Materials | Complete list of parts needed to manufacture one box |
| **NRE** | Non-Recurring Engineering | One-time design, development and production setup costs |
| **VAT** | Value-Added Tax | TVA in French |

**ESP32, INA228, A7670E, ACS712 and MCP7940N are component model names**, rather than abbreviations you need to memorise.

---

# Djua — Infrastructure de production, année 1

Consolidated in Docs on <date start="2026-11-02" />.

[Source conversation](https://chatgpt.com/c/6ae84d25-ffe8-83ea-9845-7479f536ad91)

Preliminary architecture and budget allowances. The subsequent telecom study is a separate Docs entry; its narrower cloud baseline and this preliminary scenario budget have different scopes and must not be added together.

# Djua — Production infrastructure plan for Year 1

Planning horizon: First 12 months · Initial operator: Orange RDC · Fleet: 100–5,000 IoT boxes · Primary telemetry channel: SMS

With this new information, I'd change our initial hosting recommendation.

**Djua should be designed as a production-grade, SMS-first IoT SaaS platform, not simply a web application with an IoT database attached.**

And importantly, **5,000 IoT boxes do not automatically require expensive cloud infrastructure**\. The bigger challenges are SMS delivery cost, telecom throughput, message reliability, device security, data storage, and operational monitoring.

## 1\. The architecture I recommend

I would separate Djua into three systems\:

1. **Telecom infrastructure\:** receives SMS messages from the Djua boxes and makes them accessible to Djua.
2. **IoT data platform\:** validates, decodes, stores and analyzes device telemetry.
3. **Djua SaaS platform\:** handles solar recommendations, sales, installations, monitoring, alerts, diagnostics and interventions.

**100–5,000 Djua Boxes**

GSM modules · Measurements · GPS · SMS

Mobile network / SMS

**Orange SMS Gateway / Broker**

Carrier-managed inbound SMS reception

API / Webhook / SMPP integration

Secure delivery to Djua

**IoT Ingestion API**

Authentication · Deduplication · Raw message archive

**Durable Message Queue**

Buffering · Retry · Failure handling

**Telemetry Processing Workers**

Decode · Validate · Detect anomalies · Trigger alerts

**PostgreSQL**

Customers · Devices · Installations · Tickets

**Time-Series Storage**

Measurements · History · Aggregates

**Djua Backend API**

Business processes · AI services · Access control

**Djua Web App / PWA**

Orange Sales · Administrators · Technicians · Support

The important difference from our previous architecture is the **durable ingestion pipeline** between the SMS gateway and the database.

If 500 boxes send SMS while the database is briefly unavailable, the messages should remain in a queue and be processed later, rather than disappearing.

## 2\. First, understand the actual SMS load

We need to decide how frequently each box reports its measurements. SMS is not a continuous streaming protocol, so the telemetry frequency directly determines the operating cost and how quickly Djua detects problems.

Here is a calculator showing the impact.

**SMS volume and cost simulator** (Scenario model)

Number of active boxes

> **Slider**
>
> Current value unavailable.
>
> **Range:** 100 to 5000
>
> **Step:** 100

100 5,000

Telemetry frequency

Every hour

Every 30 minutes

Every 15 minutes

Every 5 minutes

Illustrative price per SMS segment

- $0\.001
- $0\.005
- $0\.01
- $0\.02
Current selection unavailable.

SMS segments per report

- 1 segment
- 2 segments
- 3 segments
Current selection unavailable.

---

Monthly SMS segments

Monthly SMS cost

# \$

Assumes a 30-day month, every box transmits on schedule, and one fixed tariff per segment. These are hypothetical prices, not confirmed Orange RDC enterprise tariffs. Excludes SIM fees, gateway charges, retries and taxes.

At 5,000 boxes, one report every 15 minutes produces **14.4 million reports per month**\. Even at just \$0.005 per SMS segment, that represents \$72,000/month in SMS charges.

This could become substantially more expensive than hosting the entire software infrastructure.

**My initial suggestion\:** start with one report per hour for the pilot, and have the box transmit immediately for important events such as a disconnection or suspected tampering. We can adjust this once we understand which anomalies Orange needs to detect promptly and what the telecom network can support.

SMS supports store-and-forward delivery, but it does not guarantee timely arrival, exact ordering or perfect delivery. The box needs local buffering, sequence numbers, retries and a clear policy for missed messages. 

## 3\. The first major dependency: Orange's inbound SMS gateway

Since Orange RDC is your first customer, **I would try to negotiate a direct technical integration with Orange's telecom infrastructure**, rather than buying a third-party SMS service immediately.

There is an important distinction here\:

- An SMS gateway receives and routes SMS messages.
- A message broker (such as RabbitMQ or Amazon SQS) buffers messages between software services.

Orange may be able to expose incoming SMS to Djua using an HTTP API, webhooks, SMPP, or another enterprise integration. We should not assume that this access is already available.

Orange's public SMS API supports sending messages and receiving delivery receipts, but its published documentation does not establish that arbitrary inbound telemetry SMS are supported through that API. 

AWS's standard two-way SMS offering also lists the DRC as not supporting inbound two-way SMS, so I would not choose that as the gateway without a separate arrangement. 

For Orange, we need to confirm\:

| Technical question | Why it matters |
|--------|--------|
| Can Orange expose mobile-originated SMS to Djua? | Establishes how data enters the cloud |
| Can we obtain a dedicated receiving number or short code? | Defines how boxes address their reports |
| What is the cost per device-to-platform SMS? | Determines operating cost |
| What throughput can the gateway sustain? | Prevents delays as the fleet expands |
| Does the gateway provide delivery IDs, retries and authentication? | Supports reliable ingestion |
| Can device SIMs use special M2M/SMS tariffs? | Potentially changes the project's economics |

At 5,000 devices reporting hourly, average throughput is only about 1.4 SMS/second. But if all devices send on the hour, the gateway may receive thousands within a few seconds. We should randomize reporting schedules, and have a buffering strategy for bursts.

If Orange cannot offer a suitable gateway, we can evaluate a specialized aggregator with **verified inbound coverage in the DRC**, or an operator-approved dedicated receiving gateway with redundant GSM modems. A single modem is not a credible production solution for 5,000 devices.

## 4\. Infrastructure components for the first year

Here's the stack I'd actually budget for.

| Component | Recommended technology | Responsibility |
|--------|--------|--------|
| Frontend | React PWA + Cloudflare Pages | Operator and technician interfaces |
| Backend | Spring Boot or FastAPI in Docker | Core Djua business API |
| SMS adapter | Dedicated ingestion service | Integrate with Orange's SMS gateway |
| Message queue | Amazon SQS | Durable buffering, retries and dead-letter queue |
| Processing workers | Dockerized workers | Decode telemetry, validate and detect anomalies |
| Business database | Managed PostgreSQL | Customers, installations, products and tickets |
| Telemetry database | PostgreSQL partitioned tables | Historical measurements, aggregates |
| File storage | S3-compatible object storage | Quotes, reports and documents |
| AI layer | External model API + application services | Diagnostic support and assistance |
| Monitoring | Sentry + infrastructure metrics | Errors, queue backlog, ingestion failures |
| Security | WAF, secrets manager, RBAC | Access control and infrastructure protection |
| CI/CD | GitHub Actions | Testing, building and deploying releases |

For the first year, I would use **one PostgreSQL instance with separate logical schemas for business data and telemetry**, not two independent database servers.

Partitioning and aggregation can handle the expected volume initially. TimescaleDB is worth considering when time-series queries and retention management become more demanding. 

I would also avoid Kubernetes, Kafka and a large microservices architecture during the first year. They introduce operational complexity that Djua does not yet need.

## 5\. How much data storage will Djua need?

Assume one telemetry message contains electrical measurements, battery-related estimates, device status and occasional GPS data.

A working planning assumption is **0.5–1.5 KB of effective database storage per accepted measurement**, including typical overhead and indexes. Actual size will depend on schema and indexing, and raw JSON archives may need additional space.

| Fleet size | Reports/day (hourly) | One-year record count | Approx. raw telemetry table storage |
|--------|--------|--------|--------|
| 100 boxes | 2,400 | 876,000 | 0.4–1.3 GB |
| 1,000 boxes | 24,000 | 8.76M | 4.4–13.1 GB |
| 5,000 boxes | 120,000 | 43.8M | 21.9–65.7 GB |

These numbers assume the fleet is at its stated size for the entire year. A gradual rollout would generate fewer records.

I recommend retaining full-resolution measurements for 90 days in the primary database, keeping hourly and daily aggregates for longer-term reporting, and archiving older raw messages in lower-cost object storage if operational or contractual requirements call for it.

Also, Djua should not treat the most recent GPS report as real-time location. The dashboard must display when a location was last verified.

## 6\. Production reliability and security requirements

A production deployment should have these capabilities from the first pilot, even with just 100 boxes.

**Reliable ingestion**

Persist the incoming message before acknowledging delivery to the SMS gateway. Use at-least-once processing with idempotent database writes and dead-letter handling.

**Device identity and authentication**

Give every box a unique device ID and secret. Authenticate payloads using a compact message authentication code, and include a sequence number to reject replayed data. A sender phone number alone is not sufficient proof of identity.

**SMS-safe payload protocol**

Define a versioned, compact encoding that fits within one SMS segment when possible, with validation and a checksum or authentication tag. Plan for duplicated, delayed and out-of-order messages. The SMS body itself is not end-to-end encrypted.

**Backup and disaster recovery**

Automated database backups, point-in-time recovery where supported, separate backup storage, and regular restoration tests. Define recovery-time and recovery-point targets with Orange.

**End-to-end observability**

Monitor SMS arrival rate, unrecognized devices, message decoding failures, queue age, missing reports, database performance and application errors.

**Secure operator access**

Separate Orange administrators, shop staff, technicians and support roles. Use MFA for privileged accounts, encrypted connections, audit logs and restricted access to customer GPS history.

One design constraint is particularly important: if a device reports every hour, **you cannot honestly advertise sub-minute remote fault detection**\. The firmware can detect faults locally and send immediate SMS alerts, but a network outage can still delay them. The UI should show a device's last contact and telemetry freshness.

## 7\. Estimated monthly infrastructure budget

For the first year, I'd provision enough resources for production reliability without paying for enterprise-scale infrastructure before it is needed.

These are **planning allowances**, not provider quotations. They assume managed hosting, a single primary region, a separate ingestion worker, a managed queue, backups and basic monitoring.

| Infrastructure | 100–500 boxes | 1,000–2,000 boxes | 5,000 boxes |
|--------|--------|--------|--------|
| Frontend + CDN | \$0–10 | \$0–15 | \$0–25 |
| Backend API | \$25–60 | \$50–120 | \$100–250 |
| SMS ingestion + workers | \$15–50 | \$40–100 | \$80–200 |
| PostgreSQL + backups | \$40–100 | \$80–180 | \$150–350 |
| Queue + object storage | \$5–20 | \$15–40 | \$30–100 |
| Monitoring + security | \$20–60 | \$40–100 | \$75–175 |
| **Monthly infrastructure budget** | **\$105–300** | **\$225–655** | **\$455–1,080** |

These estimates exclude telecom/SMS costs, device SIM subscriptions, AI API usage, domain charges, staff, incident-response support and taxes. High availability across multiple availability zones may push the upper range higher.

One useful option is AWS for the backend, queue and database together, while Cloudflare hosts the PWA. AWS SQS is a mature managed queue with pay-per-request pricing. 

I would consider two hosting configurations\:

- **Lower operational complexity\:** Render for the API and workers, managed PostgreSQL, and managed message queue. Appropriate for the early commercial pilot.
- **Stronger long-term infrastructure integration\:** AWS ECS/Fargate or EC2, SQS, RDS PostgreSQL, S3 and CloudWatch. More setup work but tighter infrastructure integration and a clearer route to high availability.

For Djua, I lean toward **AWS for the IoT ingestion and backend infrastructure**, provided we have the engineering capacity to manage it properly. The SMS gateway itself can remain with Orange.

## 8\. Deployment roadmap for Year 1

Months

## 1–2

**Production foundation**

Finalize the Orange SMS integration, deploy the PWA and backend, configure database backups, define the SMS protocol, build ingestion, queue processing and monitoring. Establish staging and production environments.

---

Months

## 3–4

**Pilot: 100 boxes**

Validate telecom delivery, accuracy, device identity, missing-message recovery, alerts and technician workflows. Measure actual infrastructure and SMS costs.

---

Months

## 5–8

**Scale toward 1,000 boxes**

Introduce automated capacity tests, stronger incident monitoring, optimized telemetry queries and verified recovery procedures. Confirm operating margins before larger deployment.

---

Months

## 9–12

**Ready for 5,000 boxes**

Load-test burst ingestion, scale workers independently, verify storage retention and backups, and introduce infrastructure redundancy according to the agreed service-level targets.

These are deployment targets, not automatic rollout commitments. Advancing to each phase should depend on successful field tests and Orange's commercial approval.

## 9\. What I would prioritize before writing the infrastructure code

There are three technical decisions that will affect the entire system.

**First: the SMS gateway contract.** We need Orange to confirm that inbound machine-generated SMS can be forwarded reliably into Djua and establish the real tariffs and gateway throughput. This is the biggest unknown.

**Second: the data transmission protocol.** For example, we should determine exactly which measurements fit into one SMS and how often we need them: panel voltage/current, battery-side measurements, output consumption, integrity indicators, GPS and timestamps. We should not force all of these into every single report if doing so increases SMS costs unnecessarily.

**Third: the reliability target.** We should agree on acceptable delays, maximum telemetry data loss, recovery objectives, expected service availability and whether Orange requires dedicated environments or particular data-hosting arrangements. These choices determine whether a basic managed deployment suffices or redundancy is essential from day one.

### My recommendation

Build **one modular Djua backend, one separate SMS ingestion service, durable queue-backed workers, and a managed PostgreSQL database**\. Deploy using containers and infrastructure as code, with staging and production separated.

Design to handle 5,000 devices, but provision for actual usage and scale in stages.

And there's one question I want to settle before we go into a detailed AWS architecture\:

**Will Orange provide the SMS gateway/broker and forward the data to Djua through an API, or is Djua expected to operate its own SMS receiving gateway?**

That distinction affects the infrastructure architecture, the financial model, and the division of responsibility between Djua and Orange.

---

# Djua — Étude télécom et cloud : résultats et livrables

Consolidated in Docs on <date start="2026-11-02" />.

[Source conversation](https://chatgpt.com/c/6ae85831-7a7c-83e9-8402-472cd9fe3961)

Available result summary from the source chat, not the full study. Its reported prices and regulatory/service claims have not been independently reverified during this transfer. The original PDF study, financial Excel model, architecture PDF and ZIP remain in the source chat and have not been uploaded to Notion.

L’étude est prête, avec **41 sources et un modèle Excel de neuf feuilles vérifié**.

Je recommande **Orange M2M avec collecte SMS entrante dédiée**, puis **AWS Lightsail + SQS + PostgreSQL HA**, sous réserve de validation de l’hébergement hors RDC. Le socle cloud calculé atteint **131,50 USD/mois**, ou **149,50 USD avec provisions**, hors SMS, IA, file et taxes. 

- (Original file available in the source chat.)
- (Original file available in the source chat.)
- (Original file available in the source chat.)
- (Original file available in the source chat.) — contient aussi la matrice fournisseurs, le courriel de consultation, la checklist et les sources.

**Le tarif SMS reste déterminant.** La croissance illustrative de 100 à 5 000 boîtiers donne **114 416,85 USD la première année**, avec un tarif hypothétique de 0,005 USD/segment et un relevé horaire. Ce montant est une simulation, pas un devis Orange.

Priorité : confirmer la collecte MO et obtenir une offre pérenne. L’ancienne API SMS Orange RDC annonce son arrêt au **1er décembre 2026**. Le courriel de consultation est préparé, sans envoi. 

---

# Djua — Définition du MVP : plateforme, IA et IoT

Consolidated in Docs on <date start="2026-11-02" />.

[Source conversation](https://chatgpt.com/c/6acc6707-b7bc-83e9-9cb3-d33c57903e3c)

Earlier product definition consolidated with today's documentation. Product scope, not a declaration that all features are implemented. The source's final repeated definition was truncated in retrieval; the available vision, modules, scope, delivery priorities, success measures and technical requirements are preserved below. Original Word/PDF versions remain in the source chat.

# DJUA — Définition du MVP

Version produit • Plateforme logicielle, intelligence artificielle et IoT

## 1\. Vision du projet

**Djua est une plateforme intelligente de gestion des opérations solaires qui permet aux opérateurs PAYGo et aux distributeurs de kits solaires de gérer l'ensemble du cycle de vie de leurs installations : du dimensionnement initial à la résolution des incidents sur le terrain.**

La plateforme combine un logiciel web, des modèles d'analyse et de diagnostic assistés par IA, ainsi qu'une solution IoT capable de remonter les données des installations.

L'objectif du MVP est de passer d'une gestion principalement manuelle et réactive — où le client appelle le centre d'assistance pour signaler un problème — à une gestion centralisée, proactive et pilotée par les données.

Djua doit permettre à un opérateur de répondre à cinq questions essentielles \:

- **Quoi installer ?** Dimensionner une solution solaire adaptée aux besoins du client.
- **Où en est l'installation ?** Suivre les étapes, les responsables et la mise en service.
- **Quel est l'état du parc ?** Visualiser les performances et l'intégrité des installations.
- **Quel problème se produit et pourquoi ?** Détecter les anomalies et assister leur diagnostic.
- **Qui doit intervenir et comment résoudre le problème ?** Orienter le client et affecter automatiquement les interventions aux techniciens appropriés.

Le MVP doit démontrer que ces fonctions peuvent fonctionner dans un même parcours opérationnel, sans chercher à automatiser dès le départ toutes les activités d'un opérateur solaire.

## 2\. Architecture fonctionnelle du MVP

**1\. Dimensionnement solaire**

Besoins client, calcul énergétique, recommandation de kit

**2\. Installation et mise en service**

Suivi des étapes, géolocalisation, validation et activation

**3\. IoT et collecte des données**

Production, consommation, état de la box et position GPS

**4\. Monitoring et diagnostic assisté par IA**

Détection d'anomalies, alertes priorisées et hypothèses de diagnostic

**5\. Assistance, ticketing et intervention**

Bot client, affectation du technicien, suivi du ticket et résolution

Un système central de gestion relie les cinq étapes et conserve l'historique de chaque installation.

Cette architecture repose sur une idée centrale : **chaque installation possède une fiche numérique unique**, enrichie au fil du temps par son dimensionnement, son historique d'installation, ses données IoT, ses alertes, ses diagnostics et ses interventions.

## 3\. Les fonctionnalités du MVP

### Module 1 — Dimensionnement solaire intelligent



**Objectif \:** recommander une solution solaire adaptée aux besoins réels du client avant l'installation.

Le dimensionnement constitue le point d'entrée du cycle de vie de l'installation.

Fonctionnalités incluses \:

- Collecte des informations sur le client, la localisation et les besoins énergétiques.
- Identification des appareils à alimenter, de leur puissance et de leur durée d'utilisation.
- Calcul de la consommation quotidienne estimée en Wh/jour.
- Dimensionnement de la capacité de batterie et de la puissance photovoltaïque selon des règles techniques explicites.
- Correspondance avec un catalogue limité de kits compatibles, avec prix et caractéristiques.
- Présentation de la solution recommandée, des hypothèses et des limites du système.
- Génération d'une fiche de dimensionnement associée au client et à sa future installation.

**Rôle de l'IA \:** faciliter la collecte des besoins, interpréter les réponses et expliquer les recommandations. Les calculs énergétiques restent déterministes et vérifiables, et ne sont pas laissés à la seule décision d'un modèle de langage.

**Résultat attendu \:** une recommandation exploitable qui peut être transformée en dossier d'installation.

### Module 2 — Suivi des installations et mise en service



**Objectif \:** assurer la traçabilité de chaque installation, depuis la validation du kit jusqu'à sa mise en service.

Fonctionnalités incluses \:

- Création d'un dossier d'installation à partir du dimensionnement validé.
- Affectation d'un installateur ou d'une équipe responsable.
- Suivi des étapes : à planifier, planifiée, en cours, en attente, installée, mise en service et validée.
- Enregistrement des dates, des responsables, des commentaires et des justificatifs utiles.
- Enregistrement des coordonnées GPS et de l'identifiant de l'installation.
- Checklist de mise en service pour confirmer que l'équipement a été installé et contrôlé.
- Association de la box IoT à l'installation, lorsque celle-ci en est équipée.
- Historique des modifications et des validations.

**Résultat attendu \:** l'opérateur sait où se trouve chaque dossier, qui en est responsable et quelles installations sont réellement actives.

Le MVP ne nécessite pas encore un système complet d'optimisation des tournées d'installation.

### Module 3 — Monitoring centralisé du parc solaire



**Objectif \:** donner à l'opérateur une vue centralisée de l'état de son parc et détecter les installations nécessitant une attention particulière.

Le tableau de bord doit présenter \:

- Le nombre total d'installations enregistrées et mises en service.
- Le nombre d'installations connectées, déconnectées ou sans données récentes.
- La production solaire et la consommation énergétique, lorsque les équipements permettent de les mesurer.
- Les indicateurs de batterie disponibles, par exemple l'état de charge.
- Les alertes actives, classées par niveau de priorité.
- Les installations présentant des performances anormales.
- La répartition géographique des installations et des incidents.
- Les historiques de production, de consommation et d'état des équipements.
- Les filtres par région, type de kit, statut, période et opérateur.

Le tableau de bord doit distinguer clairement \:

- Une installation qui fonctionne normalement.
- Une installation présentant une anomalie énergétique.
- Une installation dont la box ne communique plus.
- Une installation dont les données sont insuffisantes pour conclure.

**Résultat attendu \:** les équipes passent d'une connaissance partielle du parc à une visibilité opérationnelle fondée sur des données réelles.

### Module 4 — Détection des problèmes et diagnostic assisté par IA

**Objectif \:** identifier les anomalies avant qu'elles ne deviennent des réclamations et aider les équipes à comprendre leur origine probable.

Le MVP doit commencer par des règles de détection ciblées, adaptées aux données effectivement disponibles.

| Problème détecté | Exemple de logique |
|--------|--------|
| Production insuffisante | Production mesurée inférieure à une référence attendue, en tenant compte des conditions disponibles |
| Consommation anormale | Consommation inhabituelle par rapport à l'historique ou au profil de l'installation |
| Batterie en difficulté | État de charge anormal ou comportement incompatible avec les seuils configurés |
| Absence de communication | Aucune donnée reçue au-delà d'un délai défini |
| Intégrité de l'installation | Déconnexion, défaut ou état matériel signalé par la box, si cette information est disponible |

Ces règles doivent être configurables et tenir compte de la qualité des données. Une baisse de production ne signifie pas automatiquement qu'un panneau est défectueux.

L'IA intervient ensuite pour \:

- Résumer l'anomalie et son historique.
- Expliquer les données qui ont déclenché l'alerte.
- Proposer plusieurs causes possibles, avec un niveau de confiance lorsque cela est justifié.
- Recommander les vérifications suivantes.
- Distinguer les problèmes potentiellement résolubles à distance de ceux qui nécessitent une intervention.
- Préparer un résumé technique utilisable par le service client ou le technicien.

**Point de contrôle important \:** le diagnostic de l'IA reste une hypothèse d'aide à la décision. Le système ne doit pas présenter une cause incertaine comme un fait établi.

### Module 5 — Ticketing et affectation automatique des techniciens



**Objectif \:** supprimer autant que possible l'affectation manuelle des interventions et assurer un suivi de bout en bout des incidents.

Lorsqu'une anomalie est détectée, le système doit \:

1. Créer ou mettre à jour une alerte.
2. Vérifier si un ticket existe déjà pour éviter les doublons.
3. Évaluer la priorité selon la gravité, la durée et l'impact potentiel.
4. Déterminer si le problème peut être traité à distance.
5. Créer un ticket si une action est nécessaire.
6. Sélectionner un technicien selon des critères transparents.
7. Notifier le technicien et rendre l'intervention visible dans son espace de travail.
8. Suivre l'intervention jusqu'à la résolution et à la validation de sa clôture.

Les critères d'affectation initiaux sont \:

- La zone géographique de l'installation.
- Les compétences requises.
- La disponibilité et la charge de travail.
- La priorité de l'incident.

Si aucun technicien ne correspond aux critères, le ticket doit être placé dans une file d'attente visible, avec une notification au responsable. Il ne doit jamais disparaître ou être considéré comme affecté sans confirmation.

Chaque ticket comprend au minimum l'identifiant de l'installation, les coordonnées GPS, le problème détecté, les données pertinentes, le diagnostic proposé, la priorité, le responsable, le statut et l'historique des actions.

Les statuts peuvent être : nouveau, à qualifier, affecté, en attente de contact, intervention planifiée, en cours, en attente, résolu et clôturé.

**Résultat attendu \:** une anomalie détectée devient une action suivie et attribuée, plutôt qu'un appel oublié ou une demande traitée manuellement sans visibilité.

### Module 6 — Bot d'assistance client et copilote technicien

Le MVP comprend deux expériences d'assistance distinctes, alimentées par les données et les règles opérationnelles de Djua.

**A. Bot d'assistance client**

Il aide le client à comprendre le problème et à effectuer des vérifications simples sans attendre systématiquement un technicien.

- Expliquer une alerte avec des mots accessibles.
- Poser des questions ciblées sur les symptômes.
- Guider le client dans des vérifications sans danger.
- Proposer une action simple lorsque celle-ci est adaptée au problème.
- Vérifier le résultat avec les réponses du client et les données disponibles.
- Créer ou enrichir un ticket si le problème persiste.
- Transmettre l'échange au service client si nécessaire.

---

**B. Copilote du technicien**

Il permet au technicien de mieux comprendre le problème et d'intervenir avec davantage de contexte.

- Consulter le résumé de l'installation et son historique.
- Poser des questions en langage naturel sur la production, la consommation ou les alertes.
- Comprendre pourquoi une anomalie a été détectée.
- Consulter les diagnostics précédents et les interventions similaires disponibles.
- Obtenir une checklist de vérifications adaptée.
- Enregistrer les observations, les résultats des tests et la cause confirmée.
- Documenter la solution appliquée et les éventuelles pièces nécessaires.

Les deux assistants doivent respecter les droits d'accès et utiliser les données de l'installation concernée. Ils ne doivent pas inventer de mesures, prétendre avoir effectué un contrôle physique ni autoriser des manipulations électriques dangereuses.

Le chatbot client et le copilote technicien sont deux interfaces différentes, mais ils peuvent partager les mêmes services de données, de diagnostic et de gestion des tickets.

### Module 7 — IoT : collecte des données et intégrité des installations



**Objectif \:** fournir à Djua une source de données terrain fiable, indépendamment autant que possible des fabricants des kits solaires.

La box IoT est le pont entre l'installation physique et la plateforme logicielle.

Fonctionnalités nécessaires \:

- Collecter les mesures énergétiques accessibles sur le kit : production, consommation, batterie et autres données compatibles.
- Transmettre les données à la plateforme selon une fréquence adaptée aux contraintes de connectivité.
- Associer chaque équipement à une installation identifiée.
- Transmettre l'identifiant de la box, son état de communication et les informations de diagnostic matériel disponibles.
- Fournir les coordonnées GPS ou la position connue de l'installation, selon le matériel retenu.
- Détecter les interruptions de transmission et conserver, si le matériel le permet, les données en attente de synchronisation.
- Sécuriser les échanges et permettre la surveillance de l'état de la box.
- Permettre la configuration à distance des paramètres pris en charge.

Une distinction est essentielle : **l'intégrité de la box, l'intégrité de la communication et l'intégrité du kit solaire sont trois notions différentes.** La box peut confirmer qu'elle fonctionne et communique sans pouvoir prouver que chaque composant du kit est intact.

Les capacités de détection dépendent donc des interfaces électriques, des capteurs et des informations réellement exposées par le matériel.

Pour le MVP, je recommande de limiter la compatibilité à **une ou deux familles de kits solaires**, validées techniquement. Il est préférable de démontrer une collecte fiable sur un périmètre réduit plutôt que de promettre une compatibilité universelle.

L'IoT doit avancer en parallèle du développement logiciel, avec un objectif clair : ne pas retarder la validation commerciale de Djua en attendant que tout le matériel soit finalisé.

## 4\. Le parcours opérationnel complet

Voici comment les différents modules doivent fonctionner ensemble.

1. **Dimensionner**
   
   Le conseiller renseigne les besoins, le moteur calcule les capacités nécessaires et une solution est recommandée.
2. **Installer et activer**
   
   Le dossier passe aux équipes terrain. L'installation est suivie jusqu'à la validation de la mise en service.
3. **Connecter et surveiller**
   
   La box transmet les données disponibles. Le tableau de bord met à jour l'état de l'installation.
4. **Détecter et diagnostiquer**
   
   Une règle signale une anomalie. Le système enrichit l'alerte avec les mesures pertinentes et une hypothèse de diagnostic.
5. **Assister le client**
   
   Le bot vérifie les symptômes et propose des actions simples lorsque cela est approprié.
6. **Affecter et intervenir**
   
   Si le problème nécessite une intervention, un ticket est créé et affecté au technicien approprié.
7. **Résoudre et apprendre**
   
   Le technicien documente la cause confirmée et la solution. L'historique est conservé pour améliorer les analyses futures.

Une règle importante : les alertes doivent être regroupées lorsqu'elles concernent le même incident. Une perte de communication ne doit pas créer des dizaines de tickets, et une intervention déjà en cours doit être mise à jour plutôt que dupliquée.

## 5\. Les utilisateurs du MVP

| Utilisateur | Fonction principale |
|--------|--------|
| Administrateur de l'opérateur | Configure les équipes, les zones, les règles et les accès. |
| Responsable des opérations | Supervise le parc, les alertes, les installations et les interventions. |
| Conseiller ou agent du service client | Suit les réclamations, utilise le bot et assure l'escalade des problèmes. |
| Technicien terrain | Reçoit les tickets, consulte le diagnostic et documente ses interventions. |
| Responsable des installations | Suit les dossiers d'installation et la mise en service. |
| Responsable technique | Analyse les incidents, les tendances et les performances du parc. |

Le MVP doit intégrer un contrôle d'accès par rôle. Un technicien ne doit pas nécessairement avoir accès à toutes les installations ou à toutes les informations administratives de l'opérateur.

## 6\. Ce qui est inclus et exclu du MVP

La discipline de périmètre est essentielle : Djua ne doit pas essayer de construire dès le départ un système capable de tout faire.

**Inclus dans le MVP**

- Dimensionnement énergétique déterministe et recommandation de kits.
- Suivi des installations et mise en service.
- Dashboard centralisé et historique du parc.
- Collecte IoT sur un périmètre matériel limité.
- Détection de quelques anomalies à forte valeur opérationnelle.
- Diagnostic assisté par IA et explication des alertes.
- Ticketing avec affectation automatique fondée sur des règles explicites.
- Bot client et copilote technicien.
- Gestion des rôles, des notifications et de la traçabilité.

---

**Hors périmètre initial**

- Maintenance prédictive avancée basée sur de grands volumes de données historiques.
- Compatibilité universelle avec toutes les marques et tous les modèles de kits.
- Optimisation avancée des tournées et gestion complète des stocks de pièces.
- Paiements PAYGo, recouvrement et gestion financière complète.
- Coupure ou commande automatique à distance des équipements.
- Diagnostic entièrement autonome sans validation humaine.
- Entraînement d'un modèle IA propriétaire complexe dès la première version.
- Application mobile native complète si une interface web adaptée au mobile suffit.

Le dimensionnement et le monitoring peuvent être développés et testés indépendamment, puis reliés par une fiche d'installation commune. Cette approche permet de valider progressivement le produit.

## 7\. Priorités de réalisation

Je recommande de structurer le MVP en trois lots livrables, plutôt que de lancer tous les développements simultanément.

(Lot 1)

## Socle opérationnel

**Priorité : disposer d'un produit utilisable même avant l'intégration IoT complète.**

- Gestion des utilisateurs, clients et installations.
- Dimensionnement et catalogue de kits.
- Suivi des installations et mise en service.
- Dashboard avec données disponibles ou de démonstration clairement identifiées.
- Alertes et ticketing pouvant également être déclenchés manuellement.
- Affectation des tickets selon des règles simples.

(Lot 2)

## Données IoT et intelligence opérationnelle

- Intégration de la box sur une ou deux familles de kits.
- Ingestion, historisation et contrôle de qualité des données.
- Monitoring réel, détection des anomalies prioritaires et alertes.
- Diagnostic assisté par IA à partir des données et de l'historique.
- Affectation automatique déclenchée par les incidents détectés.

(Lot 3)

## Assistance et boucle de résolution

- Bot client pour les problèmes simples.
- Copilote technique avec accès contrôlé aux données.
- Notifications, échanges et suivi des interventions.
- Clôture documentée et retour d'expérience.
- Ajustement des règles à partir des incidents observés.

Ces lots représentent des priorités de livraison, pas nécessairement trois phases strictement successives. La conception de l'IoT, du modèle de données et des interfaces de diagnostic doit commencer tôt afin d'éviter de devoir reconstruire le socle.

## 8\. Indicateurs de réussite du MVP

Le MVP ne doit pas être évalué uniquement au nombre de fonctionnalités développées. Il doit prouver que Djua améliore réellement les opérations.

| Indicateur | Ce qu'il permet de vérifier |
|--------|--------|
| Délai moyen de détection | Le problème est-il détecté plus rapidement ? |
| Taux d'alertes pertinentes | Les alertes sont-elles suffisamment fiables pour être utiles ? |
| Taux de tickets correctement affectés | Le bon technicien reçoit-il le bon incident ? |
| Délai entre détection et affectation | L'automatisation réduit-elle l'attente ? |
| Taux de résolution à distance | Le bot évite-t-il certaines interventions inutiles ? |
| Délai moyen de résolution | Les incidents sont-ils résolus plus rapidement ? |
| Taux de réussite des mises en service | Les installations sont-elles suivies jusqu'à leur activation ? |
| Disponibilité des données IoT | Les données sont-elles suffisamment complètes et récentes ? |
| Coût opérationnel par incident | La gestion des incidents devient-elle moins coûteuse ? |

Les valeurs cibles devront être établies à partir d'une mesure de référence chez l'opérateur pilote, puis ajustées pendant les tests. Il serait prématuré d'imposer des objectifs chiffrés sans connaître la qualité des données et le volume des incidents.

## 9\. Conditions techniques indispensables

Pour que ce MVP soit réalisable, quelques fondations doivent être prévues dès le départ \:

- **Un modèle de données commun \:** client, installation, kit, box, mesures, alerte, diagnostic, ticket, technicien et intervention.
- **Une API et une architecture modulaire \:** dimensionnement, monitoring, IoT, diagnostic et ticketing peuvent évoluer sans être étroitement couplés.
- **Une gestion de la connectivité faible \:** interface web adaptée au mobile, consommation de données limitée, synchronisation différée lorsque possible et gestion explicite des données anciennes.
- **Une sécurité adaptée \:** authentification, autorisations, journalisation et protection des échanges IoT.
- **Une IA contrôlée \:** données contextualisées, sources traçables, réponses adaptées aux droits de l'utilisateur et validation humaine pour les décisions importantes.
- **Une stratégie de test \:** simulations avant les premières installations réelles, puis validation sur un parc pilote.

La plateforme doit aussi distinguer les données réelles, les données simulées et les données manquantes. Un tableau de bord alimenté par des données de démonstration ne doit jamais laisser croire que les installations sont effectivement surveillées.


