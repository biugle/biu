import assert from "node:assert/strict";
import test from "node:test";
import { normalizeQueryTableResponse, type QueryTableContext } from "@biugle/react-table";
import { queryShowcaseRows } from "../src/pages/TableShowcase/api.js";
import type { QueryRow } from "../src/pages/TableShowcase/types.js";

function createQuery(): QueryTableContext<{ keyword: string }> {
  return {
    signal: new AbortController().signal,
    queryKey: ["demo"],
    pagination: { current: 1, pageSize: 5, total: 0 },
    params: { keyword: "" },
    filters: {},
  };
}

test("the query showcase sorts the full filtered data before slicing standard and legacy pages", async () => {
  for (const mode of ["standard", "legacy"] as const) {
    const query = createQuery();
    const fetchPage = async () => normalizeQueryTableResponse<QueryRow>(await queryShowcaseRows(query, mode, "", 0));
    query.sorter = { field: "name", order: "descend" };
    assert.deepEqual(
      (await fetchPage()).items.map(({ id }) => id),
      [17, 16, 15, 14, 13],
    );
    query.filters = { category: "platform" };
    query.pagination.current = 2;
    const secondPage = await fetchPage();
    assert.equal(secondPage.total, 9);
    assert.deepEqual(
      secondPage.items.map(({ id }) => id),
      [7, 5, 3, 1],
    );
    query.params = { keyword: " ROW 1 " };
    query.pagination.current = 1;
    query.sorter = { field: "name", order: "ascend" };
    assert.deepEqual(
      (await fetchPage()).items.map(({ id }) => id),
      [1, 11, 13, 15, 17],
    );
    assert.equal((await fetchPage()).total, 5);
    assert.deepEqual(
      normalizeQueryTableResponse<QueryRow>(await queryShowcaseRows(createQuery(), mode, "", 0)).items.map(
        ({ id }) => id,
      ),
      [1, 2, 3, 4, 5],
    );
  }
});

test("the query showcase handles cancellation before and during fetch and preserves the localized failure", async () => {
  const controller = new AbortController();
  const query = { ...createQuery(), signal: controller.signal };
  const response = queryShowcaseRows(query, "standard", "");
  controller.abort();
  await assert.rejects(response, { name: "AbortError" });
  await assert.rejects(queryShowcaseRows(query, "legacy", ""), { name: "AbortError" });
  await assert.rejects(queryShowcaseRows(createQuery(), "error", "Example failure", 0), { message: "Example failure" });
});
