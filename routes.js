
import fs from 'node:fs/promises';
import path from 'node:path';

const MESSAGE_FILE = path.resolve('message');

// Escape HTML characters
function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

// Read message from file
async function readMessages() {
    try {
        const content = await fs.readFile(
            MESSAGE_FILE,
            "utf-8"
        );

        return content.split(/\r?\n/).filter(Boolean);

    } catch (err) {
        if (err.code === "ENOENT") {
            return [];
        }

        throw err;
    }
}

// Save only the latest message
async function saveMessage(text) {
    const cleaned = String(text)
        .split(/\r?\n/)
        .join(" ")
        .trim();

    if (!cleaned) return;

    await fs.writeFile(
        MESSAGE_FILE,
        cleaned,
        "utf-8"
    );
}

// Render browser page
function renderPage(messages) {
    const messagesBlock = messages.length
        ? `<p>${escapeHtml(messages[0])}</p>`
        : "<p>No message yet.</p>";

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Messages</title>
</head>
<body>
    ${messagesBlock}

    <form method="POST" action="/">
        <input
            type="text"
            name="message"
            placeholder="Enter message"
            required
        >

        <button type="submit">Send</button>
    </form>
</body>
</html>`;

    return Buffer.from(html, "utf-8");
}

// Read request body
function readRequestBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];

        req.on("data", chunk => chunks.push(chunk));

        req.on("end", () => {
            resolve(
                Buffer.concat(chunks).toString("utf-8")
            );
        });

        req.on("error", reject);
    });
}

// Request handler
const requestHandler = async (req, res) => {
    try {
        // GET request
        if (req.method === "GET" && req.url === "/") {
            const messages = await readMessages();
            const body = renderPage(messages);

            res.writeHead(200, {
                "Content-Type": "text/html; charset=utf-8",
                "Content-Length": Buffer.byteLength(body)
            });

            res.end(body);
            return;
        }

        // POST request
        if (req.method === "POST" && req.url === "/") {
            const rawBody = await readRequestBody(req);
            const params = new URLSearchParams(rawBody);
            const newMessage = params.get("message") ?? "";

            await saveMessage(newMessage);

            res.writeHead(303, {
                Location: "/"
            });

            res.end();
            return;
        }

        // Other requests
        res.writeHead(405, {
            "Content-Type": "text/plain; charset=utf-8"
        });

        res.end("Method Not Allowed");

    } catch (err) {
        console.error(err);

        res.writeHead(500, {
            "Content-Type": "text/plain; charset=utf-8"
        });

        res.end("Internal Server Error");
    }
};

export default requestHandler;
