# Search filters — spec

**Status:** Draft
**Owner:** Priya Raman
**Last updated:** 2026-01-12

## Problem

People who search the same workspace every day retype the same query.
The search bar matches whole words only, so "invoice q3" and
"q3 invoice" are two different searches, and neither finds
"Invoices — Q3".

## Goals

- Find a document from a half-remembered phrase.
- Keep results instant on a 5,000-file workspace.

## Non-goals

- Search outside the open workspace.
- Ranking that needs a server-side index.

## Proposal

Add a filter row under the search input with three toggles: **Type**
(doc, comment), **Modified** (any time, last 7 days, last 30 days), and
**Author**. Selected filters stay active until the search is closed.

Filters are applied on top of the existing on-device FlexSearch index.
No new index is built, and nothing leaves the machine.

## Risks

- Extra controls may make a one-line search feel heavier than it is.

## Rollout

Ship behind a setting, default on for new workspaces.

## Open questions

- Do filters need to match partial words, or whole words only?
- Should a filter selection survive a restart?
