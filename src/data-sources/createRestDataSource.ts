import type { DataSource, TableQueryState } from '../core/types';

/** Options for {@link createRestDataSource}. */
export interface RestDataSourceOptions<TData> {
  /** Endpoint URL. */
  url: string;
  /** HTTP method. Default 'POST'. */
  method?: 'GET' | 'POST';
  /** Extra static params merged into every request. */
  params?: Record<string, unknown>;
  /** Extra headers. */
  headers?: Record<string, string>;
  /**
   * Map table query state to the request body/query payload.
   * Override to match your backend's contract.
   */
  serializeQuery?: (state: TableQueryState) => Record<string, unknown>;
  /**
   * Map the raw response JSON to rows + total.
   * Override to match your backend's response shape.
   */
  parseResponse?: (json: unknown) => { rows: TData[]; total: number };
}

function defaultSerialize(state: TableQueryState): Record<string, unknown> {
  return {
    page: state.pagination.pageIndex + 1,
    per_page: state.pagination.pageSize,
    sort: state.sorting.map((s) => ({ id: s.id, dir: s.direction })),
    search: state.search || undefined,
  };
}

function defaultParse<TData>(json: unknown): { rows: TData[]; total: number } {
  const obj = json as {
    data?: TData[];
    rows?: TData[];
    pagination?: { total?: number };
    total?: number;
  };
  const rows = obj.data ?? obj.rows ?? [];
  const total = obj.pagination?.total ?? obj.total ?? rows.length;
  return { rows, total };
}

/**
 * Build a {@link DataSource} backed by a REST endpoint using the native
 * `fetch` API (no axios dependency). Override `serializeQuery` and
 * `parseResponse` to fit any backend contract.
 *
 * @template TData Row shape.
 */
export function createRestDataSource<TData>(
  options: RestDataSourceOptions<TData>,
): DataSource<TData> {
  const {
    url,
    method = 'POST',
    params = {},
    headers = {},
    serializeQuery = defaultSerialize,
    parseResponse = defaultParse,
  } = options;

  return async (state) => {
    const payload = { ...serializeQuery(state), ...params };

    let response: Response;
    if (method === 'GET') {
      const query = new URLSearchParams();
      for (const [key, value] of Object.entries(payload)) {
        if (value !== undefined && value !== null) {
          query.append(key, typeof value === 'string' ? value : JSON.stringify(value));
        }
      }
      response = await fetch(`${url}?${query.toString()}`, {
        method,
        headers,
      });
    } else {
      response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(payload),
      });
    }

    if (!response.ok) {
      throw new Error(`Request failed: ${response.status}`);
    }

    return parseResponse(await response.json());
  };
}
