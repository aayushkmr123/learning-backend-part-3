
import http from 'node:http';
import routes from './routes.js';

const HOST = '127.0.0.1';
const PORT = 8000;

// Create server and connect routes.js
const server = http.createServer(routes);

// Start server
server.listen(PORT, HOST, () => {
    console.log(`Running at http://${HOST}:${PORT}`);
});
