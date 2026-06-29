import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { DataTable } from '../src/components/DataTable';
import type { ColumnDef } from '../src/core/types';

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
  {
    id: 'age',
    header: 'Age',
    accessorKey: 'age',
    cell: ({ value }) => <strong>{String(value)}</strong>,
  },
];

describe('<DataTable>', () => {
  it('renders headers and rows', () => {
    render(<DataTable columns={columns} data={people} />);
    expect(screen.getByText('Name')).toBeDefined();
    expect(screen.getByText('Charlie')).toBeDefined();
    expect(screen.getByText('Alice')).toBeDefined();
  });

  it('renders custom cell content', () => {
    render(<DataTable columns={columns} data={people} />);
    const cell = screen.getByText('30');
    expect(cell.tagName).toBe('STRONG');
  });

  it('sorts on header click and sets aria-sort', () => {
    render(<DataTable columns={columns} data={people} />);
    fireEvent.click(screen.getByRole('button', { name: /Name/ }));
    const header = screen.getByRole('columnheader', { name: /Name/ });
    expect(header.getAttribute('aria-sort')).toBe('ascending');
  });

  it('shows empty state', () => {
    render(<DataTable columns={columns} data={[]} emptyMessage="Nothing here" />);
    expect(screen.getByText('Nothing here')).toBeDefined();
  });

  it('renders selection checkboxes when enabled', () => {
    render(
      <DataTable
        columns={columns}
        data={people}
        enableRowSelection
        getRowId={(row) => String(row.id)}
      />,
    );
    const rowCheckboxes = screen.getAllByLabelText('Select row');
    expect(rowCheckboxes).toHaveLength(3);
    fireEvent.click(rowCheckboxes[0]!);
    expect((rowCheckboxes[0] as HTMLInputElement).checked).toBe(true);
  });

  it('disables Prev on first page', () => {
    render(<DataTable columns={columns} data={people} pageSize={2} />);
    const prev = screen.getByRole('button', { name: 'Prev' }) as HTMLButtonElement;
    expect(prev.disabled).toBe(true);
    const next = screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement;
    expect(next.disabled).toBe(false);
  });

  it('filters via search box', async () => {
    render(<DataTable columns={columns} data={people} searchDebounceMs={0} />);
    const search = screen.getByLabelText('Search table');
    fireEvent.change(search, { target: { value: 'alice' } });
    const body = screen.getByRole('table');
    // Wait for the debounced filter to apply: Charlie drops out, Alice stays.
    await waitFor(() => expect(within(body).queryByText('Charlie')).toBeNull());
    expect(within(body).queryByText('Alice')).not.toBeNull();
  });
});
