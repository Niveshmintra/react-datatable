# @niveshmintra/react-datatable

> Headless, dependency-free React data table. Bring your own data source and styles.

[![npm version](https://img.shields.io/npm/v/@niveshmintra/react-datatable)](https://www.npmjs.com/package/@niveshmintra/react-datatable)
[![CI](https://github.com/Niveshmintra/react-datatable/actions/workflows/ci.yml/badge.svg)](https://github.com/Niveshmintra/react-datatable/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/@niveshmintra/react-datatable)](./LICENSE)

Server-side or client-side sorting, pagination, search, and row selection — with
zero runtime dependencies. The core (`useDataTable`) renders nothing; you own the
markup. A styled `<DataTable>` component and an opt-in theme ship on top.

## Install

```bash
npm install @niveshmintra/react-datatable
```

`react` and `react-dom` (>=18) are peer dependencies.

## Quick start (client mode)

```tsx
import { useDataTable, type ColumnDef } from '@niveshmintra/react-datatable';

interface Person { id: number; name: string; age: number; }

const columns: ColumnDef<Person>[] = [
  { id: 'name', header: 'Name', accessorKey: 'name' },
  { id: 'age', header: 'Age', accessorKey: 'age' },
];

function People({ data }: { data: Person[] }) {
  const table = useDataTable({ columns, data, pageSize: 10 });
  // table.headers / table.rows / table.nextPage() ...
}
```

## Server mode

```tsx
import { useDataTable, createRestDataSource } from '@niveshmintra/react-datatable';

const dataSource = createRestDataSource<Person>({
  url: '/api/people',
  method: 'POST',
  // serializeQuery / parseResponse are overridable to fit any backend
});

const table = useDataTable({ columns, dataSource, pageSize: 20 });
```

The data source is a single async function `(state) => { rows, total }`. Implement
it with `fetch`, axios, Inertia, GraphQL — anything. The package knows nothing
about your backend.

> ⚠️ **Server-mode gotcha:** memoize the data source. A `dataSource` created inline
> in render is a new reference every render → infinite refetch loop. Wrap it in
> `useMemo` (or define it outside the component).

## Styled component

```tsx
import { DataTable } from '@niveshmintra/react-datatable';
import '@niveshmintra/react-datatable/styles.css'; // opt-in theme

<DataTable columns={columns} data={data} enableRowSelection />
```

Every slot is overridable via the `classNames` prop, and all elements carry stable
`rdt-*` class names — the component never depends on the theme CSS.

## Status

| Feature | State |
|---------|-------|
| Headless engine (`useDataTable`) | ✅ |
| Client sort / page / search / select | ✅ |
| Server mode via `DataSource` | ✅ |
| REST helper | ✅ |
| Styled `<DataTable>` component | ✅ |
| Opt-in theme CSS | ✅ |
| Column resize / reorder / virtualization | ⏳ later |

## License

MIT
