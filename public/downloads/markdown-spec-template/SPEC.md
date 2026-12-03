# Search filters — spec

**Status:** Review
**Owner:** Priya Raman
**Last updated:** 2026-01-19

## Problem

People who search the same workspace every day retype the same query.
The search bar matches whole words only, so "invoice q3" and
"q3 invoice" are two different searches, and neither finds
"Invoices — Q3". In the January interviews, five of six people
described this as the reason they stopped using search.

## Goals

- Find a document from a half-remembered phrase.
- Keep results under 50 ms on a 5,000-file workspace.

## Non-goals

- Search outside the open workspace.
- Ranking that needs a server-side index.

## Proposal

Add a filter row under the search input with three toggles: **Type**
(doc, comment), **Modified** (any time, last 7 days, last 30 days), and
**Author**. Selected filters stay active until the search is closed.
Each selected filter appears as a chip that can be removed with one
click.

Filters are applied on top of the existing on-device FlexSearch index.
No new index is built, and nothing leaves the machine.

## Risks

- Extra controls may make a one-line search feel heavier than it is.
- Removing a chip has to re-run the query without a visible delay.

## Rollout

Ship behind a setting, default on for new workspaces.

## Open questions

- Should a filter selection survive a restart?
