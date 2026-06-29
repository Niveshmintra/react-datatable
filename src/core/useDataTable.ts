import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type {
  ColumnDef,
  ColumnSort,
  DataSource,
  PaginationState,
  RowSelectionState,
  SortDirection,
  TableQueryState,
} from './types';

/**
 * Options for {@link useDataTable}. Provide exactly one data origin:
 * `data` for client mode (in-memory sort/page) or `dataSource` for server mode.
 *
 * @template TData Row shape.
 */
export interface UseDataTableOptions<TData> {
  columns: ColumnDef<TData>[];
  /** Client mode: full in-memory dataset. */
  data?: TData[];
  /** Server mode: async page provider. */
  dataSource?: DataSource<TData>;
  /** Initial page size. Default 10. */
  pageSize?: number;
  /** Enable sorting globally. Per-column flag overrides. Default true. */
  enableSorting?: boolean;
  /** Allow stacking multiple sort columns (shift-click). Default false. */
  enableMultiSort?: boolean;
  /** Enable row selection. Default false. */
  enableRowSelection?: boolean;
  /** Stable row id. Defaults to array index. */
  getRowId?: (row: TData, index: number) => string;
  /** Debounce (ms) before search triggers a refetch/recompute. Default 300. */
  searchDebounceMs?: number;
}

/** A resolved header cell exposed to renderers. */
export interface HeaderCell<TData> {
  column: ColumnDef<TData>;
  /** Current sort direction for this column, or null. */
  sortDirection: SortDirection | null;
  /** Whether sorting is allowed on this column. */
  canSort: boolean;
  /** Toggle sort for this column. Pass true to add to multi-sort. */
  toggleSort: (additive?: boolean) => void;
}

/** A resolved data row exposed to renderers. */
export interface TableRow<TData> {
  id: string;
  original: TData;
  index: number;
  selected: boolean;
  toggleSelected: (value?: boolean) => void;
  cells: TableCell<TData>[];
}

/** A resolved cell exposed to renderers. */
export interface TableCell<TData> {
  column: ColumnDef<TData>;
  value: unknown;
  /** Rendered content: custom `cell()` output or the raw value. */
  render: () => ReactNode;
}

/** Return value of {@link useDataTable}. */
export interface DataTableInstance<TData> {
  headers: HeaderCell<TData>[];
  rows: TableRow<TData>[];
  pagination: PaginationState;
  pageCount: number;
  total: number;
  sorting: ColumnSort[];
  search: string;
  isLoading: boolean;
  error: Error | null;
  setSearch: (value: string) => void;
  setPageIndex: (index: number) => void;
  setPageSize: (size: number) => void;
  nextPage: () => void;
  previousPage: () => void;
  canNextPage: boolean;
  canPreviousPage: boolean;
  selectedRowIds: string[];
  clearSelection: () => void;
  /** Force a refetch (server mode) or recompute (client mode). */
  refresh: () => void;
}

function resolveValue<TData>(column: ColumnDef<TData>, row: TData): unknown {
  if (column.accessorFn) {
    return column.accessorFn(row);
  }
  if (column.accessorKey) {
    return (row as Record<string, unknown>)[column.accessorKey];
  }
  return undefined;
}

function compareValues(a: unknown, b: unknown): number {
  if (a == null && b == null) {
    return 0;
  }
  if (a == null) {
    return -1;
  }
  if (b == null) {
    return 1;
  }
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b;
  }
  return String(a).localeCompare(String(b));
}

/**
 * Headless table engine. Owns sort, pagination, selection, and search state.
 * Renders nothing — feed the returned model into your own markup or the
 * shipped `<DataTable>` component.
 *
 * @template TData Row shape.
 */
export function useDataTable<TData>(
  options: UseDataTableOptions<TData>,
): DataTableInstance<TData> {
  const {
    columns,
    data,
    dataSource,
    pageSize = 10,
    enableSorting = true,
    enableMultiSort = false,
    enableRowSelection = false,
    getRowId,
    searchDebounceMs = 300,
  } = options;

  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize,
  });
  const [sorting, setSorting] = useState<ColumnSort[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [search, setDebouncedSearch] = useState('');
  const [selection, setSelection] = useState<RowSelectionState>({});

  // Server-mode fetched state.
  const [serverRows, setServerRows] = useState<TData[]>([]);
  const [serverTotal, setServerTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  const isServer = typeof dataSource === 'function';

  const rowId = useCallback(
    (row: TData, index: number): string =>
      getRowId ? getRowId(row, index) : String(index),
    [getRowId],
  );

  // Debounce search -> reset to first page.
  useEffect(() => {
    const handle = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    }, searchDebounceMs);
    return () => clearTimeout(handle);
  }, [searchInput, searchDebounceMs]);

  const queryState = useMemo<TableQueryState>(
    () => ({ pagination, sorting, search }),
    [pagination, sorting, search],
  );

  // Server fetch.
  useEffect(() => {
    if (!isServer || !dataSource) {
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    dataSource(queryState)
      .then((result) => {
        if (cancelled) {
          return;
        }
        setServerRows(result.rows);
        setServerTotal(result.total);
      })
      .catch((err: unknown) => {
        if (cancelled) {
          return;
        }
        setServerRows([]);
        setServerTotal(0);
        setError(err instanceof Error ? err : new Error('Fetch failed'));
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isServer, dataSource, queryState, refreshToken]);

  // Client-mode derived rows: filter -> sort -> page.
  const clientProcessed = useMemo(() => {
    if (isServer) {
      return { rows: [] as TData[], total: 0 };
    }
    let working = data ? [...data] : [];

    if (search) {
      const needle = search.toLowerCase();
      working = working.filter((row) =>
        columns.some((column) => {
          const value = resolveValue(column, row);
          return value != null && String(value).toLowerCase().includes(needle);
        }),
      );
    }

    if (sorting.length > 0) {
      const columnById = new Map(columns.map((c) => [c.id, c]));
      working.sort((a, b) => {
        for (const sort of sorting) {
          const column = columnById.get(sort.id);
          if (!column) {
            continue;
          }
          const result = compareValues(
            resolveValue(column, a),
            resolveValue(column, b),
          );
          if (result !== 0) {
            return sort.direction === 'asc' ? result : -result;
          }
        }
        return 0;
      });
    }

    return { rows: working, total: working.length };
  }, [isServer, data, columns, search, sorting]);

  const total = isServer ? serverTotal : clientProcessed.total;
  const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize));

  const pageRows = useMemo(() => {
    if (isServer) {
      return serverRows;
    }
    const start = pagination.pageIndex * pagination.pageSize;
    return clientProcessed.rows.slice(start, start + pagination.pageSize);
  }, [isServer, serverRows, clientProcessed.rows, pagination]);

  const toggleSort = useCallback(
    (columnId: string, additive = false) => {
      setSorting((prev) => {
        const existing = prev.find((s) => s.id === columnId);
        let nextDirection: SortDirection | null;
        if (!existing) {
          nextDirection = 'asc';
        } else if (existing.direction === 'asc') {
          nextDirection = 'desc';
        } else {
          nextDirection = null;
        }

        const allowMulti = enableMultiSort && additive;
        const others = allowMulti ? prev.filter((s) => s.id !== columnId) : [];

        if (nextDirection === null) {
          return others;
        }
        return [...others, { id: columnId, direction: nextDirection }];
      });
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    },
    [enableMultiSort],
  );

  const headers = useMemo<HeaderCell<TData>[]>(
    () =>
      columns.map((column) => {
        const canSort =
          (column.enableSorting ?? enableSorting) && column.enableSorting !== false;
        const active = sorting.find((s) => s.id === column.id);
        return {
          column,
          canSort,
          sortDirection: active ? active.direction : null,
          toggleSort: (additive?: boolean) => {
            if (canSort) {
              toggleSort(column.id, additive);
            }
          },
        };
      }),
    [columns, enableSorting, sorting, toggleSort],
  );

  const toggleRowSelected = useCallback(
    (id: string, value?: boolean) => {
      if (!enableRowSelection) {
        return;
      }
      setSelection((prev) => {
        const next = { ...prev };
        const target = value ?? !prev[id];
        if (target) {
          next[id] = true;
        } else {
          delete next[id];
        }
        return next;
      });
    },
    [enableRowSelection],
  );

  const rows = useMemo<TableRow<TData>[]>(
    () =>
      pageRows.map((original, index) => {
        const absoluteIndex =
          pagination.pageIndex * pagination.pageSize + index;
        const id = rowId(original, absoluteIndex);
        return {
          id,
          original,
          index: absoluteIndex,
          selected: Boolean(selection[id]),
          toggleSelected: (value?: boolean) => toggleRowSelected(id, value),
          cells: columns.map((column) => {
            const value = resolveValue(column, original);
            return {
              column,
              value,
              render: () =>
                column.cell
                  ? column.cell({ row: original, value, column, rowIndex: absoluteIndex })
                  : (value as ReactNode),
            };
          }),
        };
      }),
    [pageRows, isServer, pagination, rowId, selection, columns, toggleRowSelected],
  );

  const setPageIndex = useCallback(
    (index: number) => {
      setPagination((prev) => ({
        ...prev,
        pageIndex: Math.min(Math.max(0, index), pageCount - 1),
      }));
    },
    [pageCount],
  );

  const setPageSize = useCallback((size: number) => {
    setPagination({ pageIndex: 0, pageSize: size });
  }, []);

  const canPreviousPage = pagination.pageIndex > 0;
  const canNextPage = pagination.pageIndex < pageCount - 1;

  return {
    headers,
    rows,
    pagination,
    pageCount,
    total,
    sorting,
    search: searchInput,
    isLoading,
    error,
    setSearch: setSearchInput,
    setPageIndex,
    setPageSize,
    nextPage: () => setPageIndex(pagination.pageIndex + 1),
    previousPage: () => setPageIndex(pagination.pageIndex - 1),
    canNextPage,
    canPreviousPage,
    selectedRowIds: Object.keys(selection),
    clearSelection: () => setSelection({}),
    refresh: () => setRefreshToken((token) => token + 1),
  };
}
