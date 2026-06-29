import type { ReactNode } from 'react';

/** Sort direction for a single column. */
export type SortDirection = 'asc' | 'desc';

/** One active sort entry. Multiple allowed when multi-sort is enabled. */
export interface ColumnSort {
  id: string;
  direction: SortDirection;
}

/** Zero-based page index plus page size. */
export interface PaginationState {
  pageIndex: number;
  pageSize: number;
}

/** Map of row id -> selected. Absent key means not selected. */
export type RowSelectionState = Record<string, boolean>;

/** Optional sticky side for a column. */
export type ColumnPin = 'left' | 'right';

/**
 * Context handed to a column's `cell` and `accessorFn` callbacks.
 *
 * @template TData Row shape.
 */
export interface CellContext<TData> {
  row: TData;
  value: unknown;
  column: ColumnDef<TData>;
  rowIndex: number;
}

/**
 * Definition of a single column. Either `accessorKey` or `accessorFn`
 * resolves the cell value; `cell` overrides how it renders.
 *
 * @template TData Row shape.
 */
export interface ColumnDef<TData> {
  /** Stable unique id. Used for sort state and selection plumbing. */
  id: string;
  /** Header content. String, or a render function. */
  header: ReactNode | (() => ReactNode);
  /** Key on the row object to read the value from. */
  accessorKey?: keyof TData & string;
  /** Derive the value from the row instead of a flat key. */
  accessorFn?: (row: TData) => unknown;
  /** Custom cell renderer. Falls back to the resolved value. */
  cell?: (ctx: CellContext<TData>) => ReactNode;
  /** Allow sorting on this column. Defaults to the table-level flag. */
  enableSorting?: boolean;
  /** Fixed width (px number or CSS string). Omit for flex fill. */
  width?: number | string;
  /** Sticky pin side. */
  pinned?: ColumnPin;
  /** Escape hatch for adapter/UI metadata (e.g. server colId). */
  meta?: Record<string, unknown>;
}

/** The full query state a data source needs to return a page. */
export interface TableQueryState {
  pagination: PaginationState;
  sorting: ColumnSort[];
  search: string;
}

/** What a data source must return for a given query state. */
export interface DataSourceResult<TData> {
  rows: TData[];
  /** Total row count across all pages (for pagination math). */
  total: number;
}

/**
 * Server-mode data provider. Receives the current query state, returns one
 * page plus the grand total. Implement with fetch/axios/Inertia/GraphQL.
 *
 * @template TData Row shape.
 */
export type DataSource<TData> = (
  state: TableQueryState,
) => Promise<DataSourceResult<TData>>;
