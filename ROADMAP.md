# Roadmap

Where `@niveshmintra/react-datatable` is headed. This is a direction, not a
promise — order and scope may change.

## Positioning

The goal is **not** to clone AG Grid feature-for-feature. The edge is:

- **Zero runtime dependencies** — tiny install, no bloat.
- **Headless _and_ styled** — drive the engine yourself, or drop in `<DataTable>`.
- **Backend-agnostic** — any API (REST, GraphQL, Inertia, …) via a `DataSource`.

Every feature below must protect that. Anything that needs a heavy dependency
(e.g. a windowing library) ships as an **opt-in subpath** so the base package
stays dependency-free.

## Now (shipped — 0.1.x)

- Headless engine (`useDataTable`): sort, pagination, debounced search, selection.
- Client mode (in-memory) and server mode (async `DataSource`).
- Styled `<DataTable>` with accessible markup and an opt-in theme.
- `createRestDataSource` helper.

## Next (high value, low effort, stays zero-dep)

- [ ] **Column visibility** — show/hide columns at runtime.
- [ ] **Persisted table state** — sort/search/page in URL or `localStorage`,
      so reopening a page restores the view.
- [ ] **CSV export** — download the current rows.
- [ ] **Sticky header** — header stays put on vertical scroll.

## Later (medium effort)

- [ ] **Per-column filters** — a filter control per header, beyond global search.
- [ ] **Faster sorting** — typed comparators + a reused `Intl.Collator`
      instead of per-comparison `localeCompare`.
- [ ] **Indexed search** — precompute a searchable string per row; filter against
      it instead of re-stringifying every cell on each keystroke.
- [ ] **Expandable rows** — click a row to reveal a detail panel.
- [ ] **Column resize** — drag to resize.
- [ ] **Row virtualization** — render only visible rows for large datasets.
      Ships as `@niveshmintra/react-datatable/virtual` to keep the core dep-free.

## Maybe (high effort — only if demand is real)

- [ ] **Infinite / server row model** — block-based fetching for very large data.
- [ ] **Worker-based sort/filter** — offload heavy client-side work off the main thread.
- [ ] **Column reorder** (drag).
- [ ] **Inline cell editing.**
- [ ] **Row grouping.**

## Non-goals

- Matching AG Grid Enterprise scope (pivoting, range selection, integrated charts).
- Coupling to any CSS framework (Tailwind, MUI, …).
- Adding runtime dependencies to the base package.

---

Feedback and feature requests welcome — open an issue.
