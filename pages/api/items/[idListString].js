import { pipeline } from "stream/promises";
import { Readable } from "stream";
import { DPLA_ITEM_ID_REGEX } from "constants/items";
import { cancelBodies, isNetworkError, markUpstreamUnavailable, safeJson } from "lib/safeFetch";

function getErrorMessage(err) {
    if (err instanceof Error) return err.message;
    if (typeof err === "string") return err;
    return "Unknown error";
}

export default async function handler(req, res) {
    if (req.method !== "GET") {
        res.setHeader("Allow", "GET");
        res.status(405).json({ error: "Method not allowed" });
        return;
    }

    const { idListString, single } = req.query;
    if (typeof idListString !== "string") {
        res.status(404).json({ error: "Not found." });
        return;
    }
    const validIds = idListString.split(",").filter(id => !!id && DPLA_ITEM_ID_REGEX.test(id));

    if (validIds.length === 0) {
        res.status(404).json({ error: "Not found." });
        return;
    }

    if (validIds.length > 50) {
        res.status(400).json({ error: "Too many IDs requested. Maximum is 50." });
        return;
    }

    if (!process.env.API_URL || !process.env.API_KEY) {
        console.error("API configuration missing: API_URL or API_KEY not set");
        res.status(500).json({ error: "Server configuration error." });
        return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
        const apiVersion = process.env.API_VERSION || "v2";
        const baseUrl = new URL(`${process.env.API_URL}/${apiVersion}/items/`);
        baseUrl.searchParams.set("api_key", process.env.API_KEY);
        baseUrl.pathname += validIds.join(",");
        const fetchRes = await fetch(baseUrl, {
            signal: controller.signal,
            headers: { "DPLA-INTERNAL-ACCESS": process.env.DPLA_INTERNAL_ACCESS },
        });
        if (fetchRes.ok) {
            if (single === "1") {
                const data = await safeJson(fetchRes);
                if (!Array.isArray(data?.docs)) {
                    await markUpstreamUnavailable(res, fetchRes);
                    res.json({ error: "Upstream service unavailable." });
                    return;
                }
                const doc = data.docs[0];
                if (!doc) {
                    res.status(404).json({ error: "Not found." });
                    return;
                }
                res.setHeader("Content-Type", "application/json; charset=utf-8");
                res.setHeader("Cache-Control", "public, max-age=86400");
                res.status(200).send(JSON.stringify(doc, null, 2));
            } else {
                const contentType = fetchRes.headers.get("Content-Type") || "application/json; charset=utf-8";
                res.setHeader("Cache-Control", "public, max-age=86400");
                res.setHeader("Content-Type", contentType);
                res.status(200);
                try {
                    await pipeline(Readable.fromWeb(fetchRes.body), res);
                } catch (err) {
                    console.error("Error streaming upstream response.", { message: getErrorMessage(err) });
                    if (!res.headersSent) {
                        res.removeHeader("Cache-Control");
                        res.status(502).json({ error: "Upstream service error." });
                    }
                }
            }
        } else if (fetchRes.status === 404) {
            await cancelBodies(fetchRes);
            res.status(404).json({ error: "Not found." });
        } else if (fetchRes.status >= 500 || fetchRes.status === 429) {
            await markUpstreamUnavailable(res, fetchRes);
            res.json({ error: "Upstream service unavailable." });
        } else if (fetchRes.status === 400) {
            await cancelBodies(fetchRes);
            res.status(400).json({ error: "Bad request." });
        } else {
            await cancelBodies(fetchRes);
            res.status(502).json({ error: "Upstream service error." });
        }
    } catch (err) {
        console.error("Error proxying request to DPLA API.", { message: getErrorMessage(err) });
        if (res.headersSent) return;
        if (isNetworkError(err)) {
            await markUpstreamUnavailable(res, null);
            res.json({ error: "Upstream service unavailable." });
        } else {
            res.status(502).json({ error: "Upstream service error." });
        }
    } finally {
        clearTimeout(timeout);
    }
}
