import assert from "node:assert/strict";
import test from "node:test";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { Table, useQueryTable, type Column, type QueryTableContext } from "../src/index.js";
import { columns, type Row } from "./fixtures/table-functional.js";

type Params = { keyword: string };

function setupQuery() {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const requests: QueryTableContext<Params>[] = [];
  let query!: ReturnType<typeof useQueryTable<Row, Params>>;
  const queryColumns: Column<Row>[] = [
    columns[0]!,
    {
      ...columns[1]!,
      filterRender: (_, __, apply) =>
        React.createElement("button", { id: "apply-filter", onClick: () => apply("enabled") }, "Filter"),
    },
  ];
  function Harness({ keyword, reset }: { keyword: string; reset: boolean }) {
    query = useQueryTable<Row, Params>({
      queryKey: ["list"],
      params: { keyword },
      initialPagination: { current: 3, pageSize: 10 },
      resetPaginationOnParamsChange: reset,
      queryFn: (context) => {
        requests.push(context);
        return { items: [], total: 100 };
      },
    });
    return React.createElement(Table<Row>, { ...query.tableProps, columns: queryColumns, rowKey: "id" });
  }
  return {
    host,
    requests,
    render: (keyword: string, reset = true, strict = false) =>
      act(async () => {
        const content = React.createElement(Harness, { keyword, reset });
        root.render(strict ? React.createElement(React.StrictMode, null, content) : content);
      }),
    setPage: (current: number) => act(async () => query.setPagination({ current })),
    unmount: async () => {
      await act(async () => root.unmount());
      host.remove();
    },
  };
}

test("useQueryTable skips a queued request aborted by StrictMode cleanup", async () => {
  const view = setupQuery();
  try {
    await view.render("first", true, true);
    assert.equal(view.requests.length, 1);
    assert.equal(view.requests[0]?.signal.aborted, false);
  } finally {
    await view.unmount();
  }
  assert.equal(view.requests[0]?.signal.aborted, true);
});

test("useQueryTable dispatches one request per external params change with the intended page", async () => {
  const view = setupQuery();
  try {
    await view.render("first");
    await view.render("second", false);
    await view.render("third");
    assert.deepEqual(
      view.requests.map(({ params, pagination, queryParams, queryKey }) => [
        params.keyword,
        pagination.current,
        queryParams?.currentPage,
        queryKey,
      ]),
      [
        ["first", 3, 3, ["list", 3, 10]],
        ["second", 3, 3, ["list", 3, 10]],
        ["third", 1, 1, ["list", 1, 10]],
      ],
    );
  } finally {
    await view.unmount();
  }
});

test("spreading useQueryTable.tableProps resets sort and filter requests to page one", async () => {
  const view = setupQuery();
  try {
    await view.render("first");
    const sort = view.host.querySelector<HTMLButtonElement>(".biu-table__sort-button");
    assert.ok(sort);
    await act(async () => sort.click());
    await view.setPage(4);
    const filter = view.host.querySelector<HTMLButtonElement>("#apply-filter");
    assert.ok(filter);
    await act(async () => filter.click());
    assert.deepEqual(
      view.requests.map(({ pagination, sorter, filters }) => [pagination.current, sorter?.order, filters.status]),
      [
        [3, undefined, undefined],
        [1, "ascend", undefined],
        [4, "ascend", undefined],
        [1, "ascend", "enabled"],
      ],
    );
    assert.equal(sort.closest("th")?.getAttribute("aria-sort"), "ascending");
    await act(async () => sort.click());
    assert.equal(sort.closest("th")?.getAttribute("aria-sort"), "descending");
    await act(async () => sort.click());
    assert.equal(sort.closest("th")?.hasAttribute("aria-sort"), false);
  } finally {
    await view.unmount();
  }
});
