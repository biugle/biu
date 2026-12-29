import type { QueryTableContext } from "@biugle/react-table";
import { queryRows } from "./mock.js";
import type { QueryMode } from "./types.js";

function waitForQuery(signal: AbortSignal, delay: number) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", abort);
      resolve();
    }, delay);
    function abort() {
      clearTimeout(timer);
      reject(signal.reason);
    }
    signal.addEventListener("abort", abort, { once: true });
  });
}

export async function queryShowcaseRows(
  { pagination, signal, params, sorter, filters }: QueryTableContext<{ keyword: string }>,
  mode: QueryMode,
  errorMessage: string,
  delay = 420,
) {
  await waitForQuery(signal, delay);
  if (mode === "error") throw new Error(errorMessage);
  const keyword = params.keyword.trim().toLowerCase();
  const items = queryRows.filter(
    (item) => item.name.toLowerCase().includes(keyword) && (!filters.category || filters.category === item.category),
  );
  if (sorter?.field === "name" && sorter.order) {
    const direction = sorter.order === "ascend" ? 1 : -1;
    items.sort((a, b) => direction * a.name.localeCompare(b.name, undefined, { numeric: true }));
  }
  const start = (pagination.current - 1) * pagination.pageSize;
  const page = items.slice(start, start + pagination.pageSize);
  return mode === "legacy"
    ? { results: page, pagination: { totalResult: items.length } }
    : { data: { items: page, total: items.length } };
}
