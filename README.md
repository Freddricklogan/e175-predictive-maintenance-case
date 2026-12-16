# Fewer Grounded Aircraft — AI Predictive Maintenance Case Study

An executive-facing, interactive case study of the two-year economics of AI predictive maintenance for a 270-aircraft Embraer E175 regional fleet.

**Live site:** https://freddricklogan.github.io/e175-predictive-maintenance-case/

## What's inside

- **Interactive two-year ROI model.** Adjust cancellation baseline, cost per cancellation, reduction rates, materials savings, platform and build costs, or apply a benefit haircut; KPIs, the ledger and every chart recompute live.
- **Cumulative cash and payback curve.** Month-by-month position with front-loaded Year 1 costs and a pilot-to-rollout benefit ramp.
- **Sensitivity tornado.** Two-year net value under low/high swings of each driver.
- **AOG cost calculator.** The cost of a grounding and the value of avoiding them.
- **Holdout pilot simulation.** How a 90-day pilot versus control hubs should read (illustrative).
- **Human-in-the-loop-for-exceptions explorer.** Confidence threshold versus controller workload (illustrative).

## Base case

| | Year 1 | Year 2 | Two-year |
|---|---:|---:|---:|
| Total cost | $5.9M | $4.5M | $10.4M |
| Total benefit | $12.8M | $27.2M | $40.0M |
| **Net** | **$6.9M** | **$22.7M** | **$29.6M** |

Payback in month 7; at half the modeled benefits the program still returns about 1.9:1 over two years.

## Stack

Static HTML, CSS and vanilla JavaScript with [Chart.js](https://www.chartjs.org/) 4.4.1 (vendored, MIT). No build step; deployed with GitHub Pages.

## Disclaimer

Independent academic case study, not affiliated with or endorsed by any company named. Company figures come from public filings and press releases; all costs, benefits and simulations are estimates for discussion. Developed from a four-person MBA team project at Illinois Tech's Stuart School of Business (Fall 2026); site, interactive model and executive framing by Fred Logan, PhD.

## License

Content © 2026 Fred Logan. Code MIT. Chart.js is MIT-licensed (see `vendor/CHARTJS-LICENSE.md`).
