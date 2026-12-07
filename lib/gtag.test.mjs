import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";

import buildGaEvent, { GA_EVENTS } from "./buildGaEvent.js";
import { event, pageview } from "./gtag.js";

let savedTrackingId;
let calls;

beforeEach(() => {
  savedTrackingId = process.env.NEXT_PUBLIC_GA_TRACKING_ID;
  process.env.NEXT_PUBLIC_GA_TRACKING_ID = "G-TEST";
  calls = [];
  globalThis.window = { gtag: (...args) => calls.push(args) };
});

afterEach(() => {
  delete globalThis.window;
  if (savedTrackingId === undefined) {
    delete process.env.NEXT_PUBLIC_GA_TRACKING_ID;
  } else {
    process.env.NEXT_PUBLIC_GA_TRACKING_ID = savedTrackingId;
  }
});

const fields = {
  itemId: "00004e3dddc3c26b03e1e69063e3e1f8",
  title: ["A title", "Another"],
  partner: "Digital Commonwealth",
  contributor: "Boston Public Library",
};

test("GA4 event names follow the naming rules", () => {
  for (const name of Object.values(GA_EVENTS)) {
    assert.match(name, /^[a-z][a-z0-9_]{0,39}$/);
  }
});

test("event has a fixed name and one parameter per field", () => {
  event(
    buildGaEvent(GA_EVENTS.ITEM_VIEW, {
      ...fields,
      collection: [{ title: "Postcards" }],
    }),
  );
  assert.deepEqual(calls, [
    [
      "event",
      "item_view",
      {
        dpla_id: fields.itemId,
        item_title: "A title, Another",
        partner: "Digital Commonwealth",
        contributor: "Boston Public Library",
        collection: "Postcards",
      },
    ],
  ]);
});

test("collection titles are flattened from objects, arrays and strings", () => {
  const collections = [
    [{ title: "One" }, "One"],
    [[{ title: "One" }, { title: ["Two", "Three"] }], "One, Two, Three"],
    ["Already flat", "Already flat"],
    [[{ title: "" }, {}], undefined],
    [undefined, undefined],
  ];
  for (const [collection, expected] of collections) {
    calls = [];
    event(buildGaEvent(GA_EVENTS.ITEM_VIEW, { ...fields, collection }));
    assert.equal(calls[0][2].collection, expected);
  }
});

test("blank fields are left out", () => {
  event(
    buildGaEvent(GA_EVENTS.CLICK_THROUGH, {
      itemId: null,
      title: "",
      partner: undefined,
      contributor: [],
    }),
  );
  assert.deepEqual(calls[0], ["event", "click_through", {}]);
});

test("values are cut to 100 characters without splitting a surrogate pair", () => {
  event(
    buildGaEvent(GA_EVENTS.ITEM_VIEW, { ...fields, title: "x".repeat(150) }),
  );
  assert.equal(calls[0][2].item_title.length, 100);

  calls = [];
  const emojiAt100 = `${"x".repeat(99)}😀`;
  event(buildGaEvent(GA_EVENTS.ITEM_VIEW, { ...fields, title: emojiAt100 }));
  assert.equal(calls[0][2].item_title, "x".repeat(99));
});

test("pageview sends one page_view event", () => {
  pageview({
    url: "https://blackwomenssuffrage.dp.la/item/abc",
    title: "An item",
  });
  assert.deepEqual(calls, [
    [
      "event",
      "page_view",
      {
        page_title: "An item",
        page_location: "https://blackwomenssuffrage.dp.la/item/abc",
      },
    ],
  ]);
});

test("nothing is sent without a tracking id", () => {
  process.env.NEXT_PUBLIC_GA_TRACKING_ID = "";
  event(buildGaEvent(GA_EVENTS.ITEM_VIEW, fields));
  pageview({ url: "https://blackwomenssuffrage.dp.la/", title: "Home" });
  assert.equal(calls.length, 0);
});
