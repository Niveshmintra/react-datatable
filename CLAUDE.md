# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

`@niveshmintra/react-datatable` — a headless, **zero-runtime-dependency** React data table published to npm. React/react-dom are the only peer deps. Ships dual ESM+CJS + `.d.ts` + an opt-in theme CSS. First release target `0.1.0`. Scoped pkg → `publishConfig.access: public` (scoped defaults to private).

## Commands

```bash
npm run build        # tsup bundle (ESM+CJS+dts) THEN copies src/styles/datatable.css -> dist/styles.css
npm run dev          # tsup --watch
npm run typecheck    # tsc --noEmit (strict)
npm test             # vitest run (jsdom)
npm run test:watch   # vitest watch
npm run lint         # eslint src

# single test file / name filter
npx vitest run tests/DataTable.test.tsx
npx vitest run -t 'sorts on header click'
```

The CSS is **not** bundled by tsup — `build` copies it via a shell `cp`. If you add more stylesheets or entry points, update both `tsup.config.ts` and the `cp` in `package.json`'s `build` script, plus the `exports` map.

## Architecture

Two layers, both exported from `src/index.ts`:

1. **Headless engine** — `src/core/useDataTable.ts`. Owns all state (sort, pagination, selection, debounced search — default 300ms) and renders nothing. Returns a `DataTableInstance` model for consumers who want their own markup: `headers`/`rows`, pagination (`pagination`, `pageCount`, `total`, `setPageIndex`/`setPageSize`, `nextPage`/`previousPage`, `canNextPage`/`canPreviousPage`), search (`search`, `setSearch`), selection (`selectedRowIds`, `clearSelection`; per-row `toggleSelected`), async status (`isLoading`, `error`), and `refresh()` (force refetch server / recompute client via an internal refresh token).
2. **Styled component** — `src/components/DataTable.tsx`. Calls `useDataTable` internally and renders semantic `<table>` markup with `rdt-`-prefixed classes. Props are a superset of `UseDataTableOptions` plus presentational extras: `className`/`classNames` (per-slot overrides: root, toolbar, search, tableWrapper, table, th, td, tr, pagination), toggles `showToolbar`/`showPagination`, `emptyMessage`/`loadingMessage`/`searchPlaceholder`, `pageSizeOptions` (default `[10,20,50,100]`), and `onRowClick`. Accessibility is baked in: sortable headers are `<button>`s with `aria-sort`; selection adds a select-all-on-page header checkbox. The component owns the engine — for full control drive `useDataTable` yourself.

Types live in `src/core/types.ts` (`ColumnDef`, `DataSource`, `TableQueryState`, `CellContext`, …).

### Client vs server mode (the central design split)

`useDataTable` takes **either** `data` (client mode) **or** `dataSource` (server mode), never both:

- **Client mode** — in-memory `filter → sort → page` derived via `useMemo` over the full `data` array.
- **Server mode** — `dataSource: (state: TableQueryState) => Promise<{ rows, total }>` is called inside a `useEffect` keyed on the query state; the engine just renders what comes back and uses `total` for pagination math.

The package is deliberately ignorant of any backend. `src/data-sources/createRestDataSource.ts` is an optional helper built on native `fetch` (no axios); its `serializeQuery`/`parseResponse` are overridable so any contract fits. Consumers needing auth/interceptors are expected to write their own `DataSource`.

### Critical gotcha: `dataSource` identity

In server mode the fetch `useEffect` depends on the `dataSource` reference. A `dataSource` created inline in render is a new reference every render → infinite refetch loop. **Always `useMemo` the data source** (and document this in examples).

### Column model

A `ColumnDef` resolves its value via `accessorKey` or `accessorFn`; `cell?: (ctx: CellContext) => ReactNode` overrides rendering. `meta` is an untyped escape hatch consumers use to carry adapter data (e.g. a backend column id). Sorting is single-column by default; `enableMultiSort` allows shift-click stacking. Header click cycles asc → desc → cleared.

### Styling

Opt-in theme: `src/styles/datatable.css` is a self-contained CSS-variable theme scoped to `.rdt-root`, with auto dark mode via `prefers-color-scheme` (override with `.rdt-light`). The component never depends on it — every slot takes a class via the `classNames` prop, and all rendered elements use stable `rdt-*` class names. Pinned columns emit `rdt-th--pin-{left,right}` / `rdt-td--pin-{left,right}`; sortable headers carry `rdt-th--sortable`; selected rows `rdt-tr--selected`; clickable rows (`onRowClick`) `rdt-tr--clickable`. Do not couple the component to Tailwind or any framework.

## Conventions

- Strict TS with `noUncheckedIndexedAccess` and `verbatimModuleSyntax` — use `import type` for type-only imports; array index access is `T | undefined`.
- Keep the core dependency-free. Anything Node/DOM-host-specific (axios, framework adapters) belongs in the consumer, not here.
- Tests are colocated in `tests/`, jsdom + Testing Library, covering both the engine hook and the styled component.
