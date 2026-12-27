import fs from "fs";
import { Readable } from "stream";
import { pipeline } from "stream/promises";

const pdfSender = async (req, res) => {
    const { query: {collectionId, pdfId}} = req;

    if (collectionId !== 'ida-b-wells' &&
        collectionId !== 'claire-collins-harvey') {
        res.statusCode = 404;
        res.end("Unknown Collection ID.");
        return;
    }

    const filePath = `constants/${collectionId}.js`;
    const collectionData = fs.readFileSync(filePath, 'utf8');
    const json = JSON.parse(collectionData);

    if (!json.hasOwnProperty(pdfId)) {
        res.statusCode = 404;
        res.end("Unknown PDF ID.");
        return;
    }

    const item = json[pdfId];
    const url = new URL(item.href);
    url.protocol = "http";
    const controller = new AbortController();
    const onClose = () => {
        if (!res.writableFinished) controller.abort();
    };
    res.once("close", onClose);
    try {
        // Bound the wait for headers without cutting off a large download.
        const timeout = setTimeout(() => controller.abort(), 30000);
        let pdf;
        try {
            pdf = await fetch(url.toString(), { signal: controller.signal });
        } finally {
            clearTimeout(timeout);
        }
        if (res.destroyed) return;
        if (!pdf.ok || !pdf.body) {
            controller.abort();
            console.error("[PDF] Upstream error:", pdf.status, pdf.statusText);
            res.statusCode = 502;
            res.end("Failed to fetch PDF.");
            return;
        }

        const contentLength = pdf.headers.get("content-length");
        if (contentLength) res.setHeader("Content-Length", contentLength);
        res.setHeader("Content-Type", "application/pdf");
        await pipeline(Readable.fromWeb(pdf.body), res);
    } catch (err) {
        // A disconnected client or a failed pipeline may already have closed res.
        if (res.destroyed || res.writableEnded) return;
        console.error("[PDF] Proxy error:", err);
        if (res.headersSent) {
            res.destroy();
            return;
        }
        res.removeHeader("Content-Length");
        res.removeHeader("Content-Type");
        res.statusCode = 502;
        res.end("Failed to fetch PDF.");
    } finally {
        res.off("close", onClose);
    }
};

export default pdfSender;
