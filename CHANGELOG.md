# Changelog

All notable changes to this project are documented here. Format based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.2] - 2026-06-29

### Changed

- Expanded README into a proper reference: headless render example, full
  `ColumnDef` docs (including custom `cell` renderers), `createRestDataSource`
  request/response contract, and API tables for options, the returned instance,
  and `<DataTable>` props. Added sorting and accessibility notes.

## [0.1.1] - 2026-06-29

### Changed

- README: added npm/CI/license badges, styled-component usage, and the
  server-mode memoization gotcha; corrected the feature status table.

### Added

- `CHANGELOG.md` and a tag-triggered npm publish workflow (with provenance).

## [0.1.0] - 2026-06-29

### Added

- Headless engine `useDataTable` — owns sort, pagination, row selection, and
  debounced search (300ms default); renders nothing.
- Client mode (in-memory `data`) and server mode (async `dataSource`).
- Styled `<DataTable>` component with semantic `<table>` markup, `rdt-*` classes,
  accessible sortable headers (`aria-sort`), and per-slot `classNames` overrides.
- Opt-in CSS theme (`@niveshmintra/react-datatable/styles.css`) with auto dark mode.
- `createRestDataSource` fetch helper with overridable `serializeQuery` /
  `parseResponse`.
- Dual ESM + CJS build with TypeScript declarations.

[0.1.2]: https://github.com/Niveshmintra/react-datatable/releases/tag/v0.1.2
[0.1.1]: https://github.com/Niveshmintra/react-datatable/releases/tag/v0.1.1
[0.1.0]: https://github.com/Niveshmintra/react-datatable/releases/tag/v0.1.0
