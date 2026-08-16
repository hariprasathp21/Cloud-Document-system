const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// In-Memory PostgreSQL / S3 simulation store
let documents = [
  { id: '1', title: 'Q3 Enterprise Financial Report', version: 2, size: '2.4 MB', owner: 'Alice Vance', permission: 'Editor', content: 'Initial Q3 financial breakdown and forecasting details...', updatedAt: new Date().toISOString() },
  { id: '2', title: 'Cloud Infrastructure Migration Roadmap', version: 1, size: '1.1 MB', owner: 'Bob Smith', permission: 'Viewer', content: 'Step-by-step AWS and PostgreSQL migration schedule...', updatedAt: new Date().toISOString() }
];

let activityLogs = [
  { id: '101', text: 'Alice Vance updated version 2 of Q3 Financial Report', time: '10 mins ago' }
];

// REST API: Get all documents
app.get('/api/documents', (req, res) => {
  res.json({ success: true, data: documents });
});

// REST API: Create or Upload Document (Simulating AWS S3 storage upload)
app.post('/api/documents', (req, res) => {
  const { title, content, owner } = req.body;
  const newDoc = {
    id: Date.now().toString(),
    title,
    version: 1,
    size: `${(Math.random() * 2 + 0.5).toFixed(1)} MB`,
    owner,
    permission: 'Owner',
    content: content || 'Start typing document contents here...',
    updatedAt: new Date().toISOString()
  };
  documents.unshift(newDoc);
  activityLogs.unshift({ id: Date.now().toString(), text: `${owner} created new document "${title}"`, time: 'Just now' });
  res.status(201).json({ success: true, data: newDoc });
});

// REST API: Update Document & Version Control
app.put('/api/documents/:id', (req, res) => {
  const { id } = req.params;
  const { content, title } = req.body;
  
  documents = documents.map(doc => {
    if (doc.id === id) {
      const updatedVersion = doc.content !== content ? doc.version + 1 : doc.version;
      const updated = { ...doc, title: title || doc.title, content: content !== undefined ? content : doc.content, version: updatedVersion, updatedAt: new Date().toISOString() };
      activityLogs.unshift({ id: Date.now().toString(), text: `Document "${updated.title}" updated to v${updatedVersion}`, time: 'Just now' });
      return updated;
    }
    return doc;
  });

  res.json({ success: true, data: documents.find(d => d.id === id) });
});

// REST API: Activity Logs
app.get('/api/activity', (req, res) => {
  res.json({ success: true, data: activityLogs });
});

// Real-Time Collaboration WebSocket Handling
wss.on('connection', (ws) => {
  ws.on('message', (message) => {
    // Broadcast real-time edits to all connected collaboration clients
    wss.clients.forEach(client => {
      if (client.readyState === ws.OPEN) {
        client.send(message.toString());
      }
    });
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Cloud DMS Backend running on port ${PORT}`));