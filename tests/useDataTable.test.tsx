import { describe, expect, it } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useDataTable } from '../src/core/useDataTable';
import type { ColumnDef, DataSource } from '../src/core/types';

interface Person {
  id: number;
  name: string;
  age: number;
}

const people: Person[] = [
  { id: 1, name: 'Charlie', age: 30 },
  { id: 2, name: 'Alice', age: 25 },
  { id: 3, name: 'Bob', age: 35 },
];

const columns: ColumnDef<Person>[] = [
  { id: 'name', header: 'Name', accessorKey: 'name' },
  { id: 'age', header: 'Age', accessorKey: 'age' },
];

describe('useDataTable client mode', () => {
  it('paginates in-memory data', () => {
    const { result } = renderHook(() =>
      useDataTable({ columns, data: people, pageSize: 2 }),
    );
    expect(result.current.total).toBe(3);
    expect(result.current.pageCount).toBe(2);
    expect(result.current.rows).toHaveLength(2);
  });

  it('sorts ascending then descending then clears', () => {
    const { result } = renderHook(() =>
      useDataTable({ columns, data: people, pageSize: 10 }),
    );

    act(() => result.current.headers[0]!.toggleSort());
    expect(result.current.rows.map((r) => r.original.name)).toEqual([
      'Alice',
      'Bob',
      'Charlie',
    ]);

    act(() => result.current.headers[0]!.toggleSort());
    expect(result.current.rows.map((r) => r.original.name)).toEqual([
      'Charlie',
      'Bob',
      'Alice',
    ]);

    act(() => result.current.headers[0]!.toggleSort());
    expect(result.current.sorting).toHaveLength(0);
  });

  it('toggles row selection when enabled', () => {
    const { result } = renderHook(() =>
      useDataTable({
        columns,
        data: people,
        enableRowSelection: true,
        getRowId: (row) => String(row.id),
      }),
    );

    act(() => result.current.rows[0]!.toggleSelected());
    expect(result.current.selectedRowIds).toEqual(['1']);

    act(() => result.current.clearSelection());
    expect(result.current.selectedRowIds).toHaveLength(0);
  });
});

describe('useDataTable server mode', () => {
  it('fetches from a data source and exposes total', async () => {
    const dataSource: DataSource<Person> = async () => ({
      rows: people.slice(0, 2),
      total: 3,
    });

    const { result } = renderHook(() =>
      useDataTable({ columns, dataSource, pageSize: 2 }),
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.rows).toHaveLength(2);
    });
    expect(result.current.total).toBe(3);
    expect(result.current.pageCount).toBe(2);
  });

  it('captures fetch errors', async () => {
    const dataSource: DataSource<Person> = async () => {
      throw new Error('boom');
    };

    const { result } = renderHook(() =>
      useDataTable({ columns, dataSource }),
    );

    await waitFor(() => {
      expect(result.current.error?.message).toBe('boom');
    });
  });
});
