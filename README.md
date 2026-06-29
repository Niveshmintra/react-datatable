# @niveshmintra/react-datatable

> Headless, dependency-free React data table. Bring your own data source and styles.

Server-side or client-side sorting, pagination, search, and row selection — with
zero runtime dependencies. The core (`useDataTable`) renders nothing; you own the
markup. A styled `<DataTable>` component and an opt-in theme ship on top.

> ⚠️ **Pre-release (`0.0.0`).** API may change. Rename the package scope before publishing.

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

## Status

| Feature | State |
|---------|-------|
| Headless engine (`useDataTable`) | ✅ |
| Client sort / page / search / select | ✅ |
| Server mode via `DataSource` | ✅ |
| REST helper | ✅ |
| Styled `<DataTable>` component | 🚧 next |
| Opt-in theme CSS | 🚧 next |
| Column resize / reorder / virtualization | ⏳ later |

## License

MIT
