# Gadget Hub: Agile delivery artefacts

**Increment:** product comparison (shortlist up to three gadgets and compare them side by side)
**Team:** Suwas Ghale (Product Owner), Ayush Himalaya Shrestha (Scrum Master), Bikram Lama (Developer / quality lead). All three write code.
**Method:** Scrum, 3 one-week Sprints, plus XP (test-first, pairing), Kanban (WIP limit 2), Lean (cut unrequested features) and BDD (Given/When/Then).

## Product Goal

Let a shopper shortlist up to three gadgets and compare their prices, stock, warranty, delivery and technical specifications in one clear view.

## Product backlog

| ID | User story | MoSCoW | Points | Sprint |
|---|---|---|---:|---|
| GH-CMP-01 | As a shopper, I want to add or remove a product from comparison on its card so that I can build a shortlist. | Must | 5 | 1 |
| GH-CMP-02 | As a shopper, I want the list limited to three unique products so that the comparison stays readable. | Must | 3 | 1 |
| GH-CMP-03 | As a shopper, I want a side-by-side table of details and specifications so that I can see the differences. | Must | 5 | 2 |
| GH-CMP-04 | As a shopper, I want to remove one product or clear the list so that I can change my mind. | Must | 2 | 2 → 3 (carried over) |
| GH-CMP-05 | As a shopper, I want my shortlist to survive a refresh so that I do not lose it. | Should | 2 | 3 |
| GH-CMP-06 | As a mobile shopper, I want the comparison to work on a narrow screen. | Must | 2 | 3 |
| GH-CMP-07 | As a shopper, I want clear empty, loading and error states so that I know what is happening. | Must | 1 | 2 |
| GH-CMP-08 | As a shopper, I want links from the comparison back to each product so that I can buy it. | Should | 1 | 3 |
| | **Total** | | **21** | |

Won't (this release): highlight the "best" value per row; saved comparisons on a customer account.

## Planning poker (Fibonacci, blind vote)

| Story | Suwas | Ayush | Bikram | Final |
|---|---:|---:|---:|---|
| GH-CMP-01 | 5 | 3 | 5 | 5 |
| GH-CMP-02 | 3 | 2 | 3 | 3 |
| GH-CMP-03 | 3 | 3 | 8 | 5 (split: fixed rows / dynamic spec rows) |
| GH-CMP-04 | 2 | 2 | 2 | 2 |
| GH-CMP-06 | 1 | 2 | 3 | 2 |

## Sprints

| Sprint | Goal | Committed | Done | Burndown (points left, day 0 to 5) |
|---|---|---:|---:|---|
| 1 | A visitor can select products and reach a comparison page | 8 | 8 | 8, 8, 8, 5, 5, 0 |
| 2 | The comparison page shows useful data and lets the shopper change the list | 8 | 6 | 8, 8, 8, 3, 2, 2 |
| 3 | The comparison is persistent, responsive, tested and ready to demo | 7 | 7 | 7, 5, 5, 3, 2, 0 |

Average velocity: 7 points per Sprint.

## Retrospective actions

| Sprint | Action | Owner |
|---|---|---|
| 1 | Written 9 pm stand-up (Done / Next / Blocked) on non-lab days; setup work goes on the board | Ayush |
| 2 | WIP limit of 2; PRs approved by someone other than the author and the story writer; message the chat before editing a shared file | Ayush, Suwas |
| 3 | Hand-over checklist for the release (README, demo roles, viva prep) | Bikram |

## Branching strategy (GitHub flow)

- `main` is always deployable and changes only through a pull request with one independent approval.
- One short-lived branch per story, named after its ID: `feature/GH-CMP-01-02-shortlist`, `feature/GH-CMP-03-04-07-compare-page`, `test/GH-CMP-api-contract`, `fix/...`.
- Run both test suites before opening the PR; merge with `--no-ff`; delete the branch; tag the release.

## Definition of Done

Acceptance criteria met; merged to `main` through a reviewed PR; both test suites pass; usable with a keyboard and at 375 px width; empty, loading and error states handled; README updated.

## Tests

| Suite | Command | Result |
|---|---|---|
| Comparison rules (test-first) | `cd frontend && npm test` | 13 passed |
| Product API contract | `cd backend && python manage.py test apps.products` | 7 passed |
| Whole backend | `cd backend && python manage.py test apps` | 34 passed |

BDD scenarios: `docs/features/compare.feature`.
