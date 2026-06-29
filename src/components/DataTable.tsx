import type { ReactNode } from 'react';
import { useDataTable } from '../core/useDataTable';
import type { DataTableInstance, UseDataTableOptions } from '../core/useDataTable';

/** Override hooks for the default class names on each slot. */
export interface DataTableClassNames {
  root?: string;
  toolbar?: string;
  search?: string;
  tableWrapper?: string;
  table?: string;
  th?: string;
  td?: string;
  tr?: string;
  pagination?: string;
}

/**
 * Props for {@link DataTable}. Extends every {@link UseDataTableOptions} field,
 * so the component owns the engine. For full control, drive `useDataTable`
 * yourself and render your own markup instead.
 *
 * @template TData Row shape.
 */
export interface DataTableProps<TData> extends UseDataTableOptions<TData> {
  className?: string;
  classNames?: DataTableClassNames;
  /** Shown when there are no rows. */
  emptyMessage?: ReactNode;
  /** Shown while a server fetch is in flight. */
  loadingMessage?: ReactNode;
  /** Render the search toolbar. Default true. */
  showToolbar?: boolean;
  /** Render the pagination footer. Default true. */
  showPagination?: boolean;
  /** Search input placeholder. */
  searchPlaceholder?: string;
  /** Page size choices in the footer. Default [10, 20, 50, 100]. */
  pageSizeOptions?: number[];
  /** Called when a body row is clicked. Adds pointer cursor to rows. */
  onRowClick?: (row: TData) => void;
}

function cx(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(' ');
}

function SortIcon({ direction }: { direction: 'asc' | 'desc' | null }) {
  if (direction === 'asc') {
    return <span className="rdt-sort-icon" aria-hidden>▲</span>;
  }
  if (direction === 'desc') {
    return <span className="rdt-sort-icon" aria-hidden>▼</span>;
  }
  return <span className="rdt-sort-icon rdt-sort-icon--idle" aria-hidden>↕</span>;
}

/**
 * Styled, batteries-included table. Wires {@link useDataTable} to semantic
 * `<table>` markup with sortable headers, a search toolbar, pagination, and
 * optional row selection. Import `@niveshmintra/react-datatable/styles.css` for the
 * default theme, or override every slot via `classNames`.
 *
 * @template TData Row shape.
 */
export function DataTable<TData>(props: DataTableProps<TData>) {
  const {
    className,
    classNames = {},
    emptyMessage = 'No rows',
    loadingMessage = 'Loading…',
    showToolbar = true,
    showPagination = true,
    searchPlaceholder = 'Search…',
    pageSizeOptions = [10, 20, 50, 100],
    onRowClick,
    ...tableOptions
  } = props;

  const table: DataTableInstance<TData> = useDataTable(tableOptions);
  const { enableRowSelection } = tableOptions;

  const pageRowIds = table.rows.map((row) => row.id);
  const allPageSelected =
    pageRowIds.length > 0 && pageRowIds.every((id) => table.selectedRowIds.includes(id));

  const toggleAllOnPage = (value: boolean) => {
    table.rows.forEach((row) => row.toggleSelected(value));
  };

  const columnCount = table.headers.length + (enableRowSelection ? 1 : 0);

  return (
    <div className={cx('rdt-root', classNames.root, className)}>
      {showToolbar && (
        <div className={cx('rdt-toolbar', classNames.toolbar)}>
          <input
            type="search"
            className={cx('rdt-search', classNames.search)}
            placeholder={searchPlaceholder}
            value={table.search}
            onChange={(event) => table.setSearch(event.target.value)}
            aria-label="Search table"
          />
        </div>
      )}

      <div className={cx('rdt-table-wrapper', classNames.tableWrapper)}>
        <table className={cx('rdt-table', classNames.table)}>
          <thead>
            <tr>
              {enableRowSelection && (
                <th className={cx('rdt-th rdt-th--select', classNames.th)} scope="col">
                  <input
                    type="checkbox"
                    aria-label="Select all rows on this page"
                    checked={allPageSelected}
                    onChange={(event) => toggleAllOnPage(event.target.checked)}
                  />
                </th>
              )}
              {table.headers.map((header) => {
                const ariaSort = header.sortDirection
                  ? header.sortDirection === 'asc'
                    ? 'ascending'
                    : 'descending'
                  : 'none';
                const headerContent =
                  typeof header.column.header === 'function'
                    ? header.column.header()
                    : header.column.header;
                return (
                  <th
                    key={header.column.id}
                    scope="col"
                    className={cx(
                      'rdt-th',
                      header.canSort && 'rdt-th--sortable',
                      header.column.pinned && `rdt-th--pin-${header.column.pinned}`,
                      classNames.th,
                    )}
                    aria-sort={header.canSort ? ariaSort : undefined}
                    style={header.column.width ? { width: header.column.width } : undefined}
                  >
                    {header.canSort ? (
                      <button
                        type="button"
                        className="rdt-th-button"
                        onClick={(event) => header.toggleSort(event.shiftKey)}
                      >
                        {headerContent}
                        <SortIcon direction={header.sortDirection} />
                      </button>
                    ) : (
                      headerContent
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {table.isLoading && table.rows.length === 0 ? (
              <tr>
                <td className="rdt-state" colSpan={columnCount}>
                  {loadingMessage}
                </td>
              </tr>
            ) : table.rows.length === 0 ? (
              <tr>
                <td className="rdt-state" colSpan={columnCount}>
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              table.rows.map((row) => (
                <tr
                  key={row.id}
                  className={cx(
                    'rdt-tr',
                    row.selected && 'rdt-tr--selected',
                    onRowClick && 'rdt-tr--clickable',
                    classNames.tr,
                  )}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                >
                  {enableRowSelection && (
                    <td className={cx('rdt-td rdt-td--select', classNames.td)}>
                      <input
                        type="checkbox"
                        aria-label="Select row"
                        checked={row.selected}
                        onChange={(event) => row.toggleSelected(event.target.checked)}
                      />
                    </td>
                  )}
                  {row.cells.map((cell) => (
                    <td
                      key={cell.column.id}
                      className={cx(
                        'rdt-td',
                        cell.column.pinned && `rdt-td--pin-${cell.column.pinned}`,
                        classNames.td,
                      )}
                    >
                      {cell.render()}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showPagination && (
        <div className={cx('rdt-pagination', classNames.pagination)}>
          <span className="rdt-pagination-info">
            Page {table.pagination.pageIndex + 1} of {table.pageCount} · {table.total} rows
          </span>
          <div className="rdt-pagination-controls">
            <select
              className="rdt-page-size"
              aria-label="Rows per page"
              value={table.pagination.pageSize}
              onChange={(event) => table.setPageSize(Number(event.target.value))}
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size} / page
                </option>
              ))}
            </select>
            <button
              type="button"
              className="rdt-page-btn"
              onClick={table.previousPage}
              disabled={!table.canPreviousPage}
            >
              Prev
            </button>
            <button
              type="button"
              className="rdt-page-btn"
              onClick={table.nextPage}
              disabled={!table.canNextPage}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
