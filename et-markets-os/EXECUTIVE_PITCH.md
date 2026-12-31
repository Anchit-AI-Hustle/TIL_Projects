# ET Markets OS: leadership brief

## The utility gap

ET Markets has broad market data, research products and editorial depth. Yet retail investors still move between news, screeners and alert tools to make and revisit decisions. The opportunity is to connect that utility while reducing interruptions. The current prototype treats fragmented paywalls, missing last-mile triggers and low signal-to-noise as product hypotheses to validate, not measured findings.

## Ten modules, ten jobs

| # | Module | User purpose | Business KPI |
| --- | --- | --- | --- |
| 1 | 30-second onboarding and tier switcher | Set experience level, investing mode and asset interests once | Activation and Day-1 retention |
| 2 | Personalized multi-asset feed | Follow news and data across ten asset classes in one adaptive stream | Daily active usage and habit loop |
| 3 | AI screener and ETStockIQ panel | Turn a research question into inspectable filters and a stock story | Core utility and paid conversion |
| 4 | Custom price, screener and news agents | Return to meaningful market changes through simulated alert previews | Retention and re-engagement |
| 5 | Learn-by-doing academy and paper sandbox | Learn concepts and practice with virtual trades and SIPs | Beginner trust and paid funnel |
| 6 | Portfolio X-Ray and broker sync preview | Review allocation, performance and sample risk flags | Switching cost and churn prevention |
| 7 | Market intelligence | Read breadth, sector signals, institutional flows and macro context | Intraday engagement |
| 8 | Research mode and notification hygiene | Reduce simulated interruptions and tune notification categories | Churn prevention and trust recovery |
| 9 | Unified membership | Compare Free with one ET Markets Pro entitlement, without secondary paywalls | Conversion and ARPU |
| 10 | ET platform audit | Review utility, friction, actionability and proposed upgrades | Executive alignment |

## Adaptive path

The eight-step ladder is Explorer, Beginner, Amateur, Intermediate, Advanced, Pro, Expert and Godmode. Explorer and Beginner emphasize plain language, generous spacing and risk guardrails. Amateur and Intermediate add fundamentals and balanced research density. Advanced and Pro add compact workflows, catalyst context and advanced screen/export entitlements. Expert and Godmode use dark, high-density views, with Godmode as the full terminal treatment. Every level works with Investor, Trader or Both modes. The funnel starts with learning and paper practice, then offers a clear Pro trial at relevant locked features.

## Directional targets and assumptions

The product thesis targets a 25% to 35% relative lift in Day-30 retention, an 18% to 25% relative lift in Free-to-Paid conversion and a 20% to 30% relative reduction in paid churn. These are directional targets, not forecasts. Validate through randomized experiments, cohort retention, paid conversion and cancellation reason tracking. The interactive pitch calculator models illustrative incremental ARR from user-entered MAU, current conversion, churn and monthly price; it assumes an 18% relative conversion lift and 20% relative churn reduction.

## Rollout

| Phase | Focus | Candidate scope |
| --- | --- | --- |
| 0 to 3 months | Trust and triggers | Custom price/screener alerts, unified entitlements and notification hygiene |
| 3 to 6 months | Research depth | Zero-ad mode, inline StockIQ panel and personalized multi-asset feed |
| 6 to 12 months | Adaptive platform | Eight-tier personalization, learning sandbox and permissioned broker-linked X-Ray |

## Prototype status

The runnable app and six-slide interactive pitch live at `/et-markets-os` and `/et-markets-os/pitch`. The local API persists prototype state in JSON. Quote requests attempt the specified ET endpoints; fallback screener, feed, breadth, flow and macro values are illustrative. Broker linking, push delivery, WhatsApp/iMessage delivery, paid subscriptions and ET feed licensing are not implemented as production integrations.
