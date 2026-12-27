import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { PassThrough } from "node:stream";
import pdfSender from "../pages/api/dpla/pdf/[collectionId]/[pdfId].js";

const req = { query: { collectionId: "ida-b-wells", pdfId: "ibwells-0010-001-10" } };

function response() {
    const res = new PassThrough();
    const headers = new Headers();
    res.setHeader = (name, value) => headers.set(name, value);
    res.getHeader = name => headers.get(name);
    res.removeHeader = name => headers.delete(name);
    return res;
}

test("PDF handler waits for the full body after the header deadline", async t => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    let body, signal;
    t.mock.method(globalThis, "fetch", async (_, options) => {
        signal = options.signal;
        return new Response(new ReadableStream({
            start(controller) { body = controller; }
        }), { headers: { "Content-Length": "8" } });
    });
    const res = response();
    const chunks = [];
    res.on("data", chunk => chunks.push(chunk));
    let settled = false;
    const done = pdfSender(req, res).then(() => { settled = true; });
    body.enqueue(Buffer.from("%PDF"));
    await new Promise(resolve => setImmediate(resolve));
    t.mock.timers.tick(31000);
    assert.equal(signal.aborted, false);
    assert.equal(settled, false);
    body.enqueue(Buffer.from("-1.7"));
    body.close();
    await done;
    assert.equal(res.writableFinished, true);
    assert.equal(Buffer.concat(chunks).toString(), "%PDF-1.7");
    assert.equal(res.getHeader("Content-Type"), "application/pdf");
    assert.equal(res.getHeader("Content-Length"), "8");
});

test("closing the response while waiting for a PDF cancels the fetch", async t => {
    let signal;
    t.mock.method(globalThis, "fetch", (_, options) => {
        signal = options.signal;
        return new Promise((_, reject) => {
            signal.addEventListener("abort", () => reject(signal.reason), { once: true });
        });
    });
    const res = response();
    const done = pdfSender(req, res);
    const closed = once(res, "close");
    res.destroy();
    await closed;
    assert.equal(signal.aborted, true);
    await done;
    assert.equal(res.writableEnded, false);
});

test("the PDF header timeout still returns a gateway error", async t => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    t.mock.method(console, "error", () => {});
    t.mock.method(globalThis, "fetch", (_, { signal }) =>
        new Promise((_, reject) => {
            signal.addEventListener("abort", () => reject(signal.reason), { once: true });
        })
    );
    const res = response();
    const done = pdfSender(req, res);
    t.mock.timers.tick(30000);
    await done;
    assert.equal(res.statusCode, 502);
    assert.equal(res.writableEnded, true);
});

test("a disconnect during a PDF download cancels the upstream read", async t => {
    let signal;
    t.mock.method(globalThis, "fetch", async (_, options) => {
        signal = options.signal;
        return new Response(new ReadableStream({
            start(controller) { controller.enqueue(Buffer.from("%PDF")); }
        }));
    });
    const res = response();
    const data = once(res, "data");
    const done = pdfSender(req, res);
    await data;
    res.destroy();
    await done;
    assert.equal(signal.aborted, true);
    assert.equal(res.writableEnded, false);
});

test("a failed PDF stream settles without a second response", async t => {
    let body;
    t.mock.method(globalThis, "fetch", async () => new Response(new ReadableStream({
        start(controller) { body = controller; }
    })));
    const res = response();
    const data = once(res, "data");
    const done = pdfSender(req, res);
    body.enqueue(Buffer.from("%PDF"));
    await data;
    res.headersSent = true;
    body.error(new Error("upstream reset"));
    await done;
    assert.equal(res.destroyed, true);
    assert.equal(res.writableEnded, false);
});
