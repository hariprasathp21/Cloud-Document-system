const API_URL = 'http://localhost:5000/api/documents';
const ACTIVITY_URL = 'http://localhost:5000/api/activity';
let documents = [];
let activities = [];
let ws = null;

// Connect to Node.js REST API & WebSocket Server
async function initSystem() {
    try {
        const res = await fetch(API_URL);
        const result = await res.json();
        if (result.success) {
            documents = result.data;
            renderVault();
            populateEditorDropdown();
        }
        const actRes = await fetch(ACTIVITY_URL);
        const actResult = await actRes.json();
        if (actResult.success) {
            activities = actResult.data;
            renderActivityLogs();
        }
    } catch (e) {
        console.error('Backend connection error:', e);
    }

    // Initialize WebSocket for real-time sync
    ws = new WebSocket('ws://localhost:5000');
    ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === 'edit') {
            const textarea = document.getElementById('editor-textarea');
            if (document.getElementById('active-doc-select').value === data.id && textarea.value !== data.content) {
                textarea.value = data.content;
            }
        }
    };
}

function switchTab(tabName) {
    ['vault', 'editor', 'audit'].forEach(t => {
        document.getElementById(`view-${t}`).classList.add('hidden');
        document.getElementById(`nav-${t}`).classList.remove('bg-sky-600', 'text-white');
        document.getElementById(`nav-${t}`).classList.add('hover:bg-slate-800', 'hover:text-white');
    });
    document.getElementById(`view-${tabName}`).classList.remove('hidden');
    document.getElementById(`nav-${tabName}`).classList.add('bg-sky-600', 'text-white');

    const titles = { vault: 'Document Vault & Cloud Storage', editor: 'Live Collaborative Co-Authoring Editor', audit: 'Version Control & PostgreSQL Audit Logs' };
    document.getElementById('page-title').innerText = titles[tabName];
    if (tabName === 'audit') initSystem();
}

function openUploadModal() { document.getElementById('upload-modal').classList.add('modal-active'); }
function closeUploadModal() { document.getElementById('upload-modal').classList.remove('modal-active'); }

async function uploadDocument(e) {
    e.preventDefault();
    const title = document.getElementById('upload-title').value;
    const content = document.getElementById('upload-content').value;
    const owner = document.getElementById('upload-owner').value;

    await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content, owner })
    });

    closeUploadModal();
    initSystem();
}

function renderVault() {
    document.getElementById('metric-total-docs').innerText = documents.length;
    const tbody = document.getElementById('document-table-body');
    tbody.innerHTML = documents.map(d => `
        <tr class="hover:bg-slate-50">
            <td class="p-4 font-semibold text-slate-900">${d.title}</td>
            <td class="p-4"><span class="px-2 py-0.5 bg-sky-100 text-sky-800 text-xs font-bold rounded">v${d.version}</span></td>
            <td class="p-4 text-slate-600">${d.size}</td>
            <td class="p-4 text-slate-600">${d.owner}</td>
            <td class="p-4"><span class="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800">${d.permission}</span></td>
            <td class="p-4 text-right space-x-2">
                <button onclick="openEditorForDoc('${d.id}')" class="text-sky-600 hover:text-sky-800 font-semibold text-sm"><i class="fa-solid fa-pen-to-square"></i> Edit</button>
            </td>
        </tr>
    `).join('');
}

function populateEditorDropdown() {
    const select = document.getElementById('active-doc-select');
    select.innerHTML = documents.map(d => `<option value="${d.id}">${d.title} (v${d.version})</option>`).join('');
    loadActiveDocument();
}

function loadActiveDocument() {
    const id = document.getElementById('active-doc-select').value;
    const doc = documents.find(d => d.id === id);
    if (doc) {
        document.getElementById('editor-textarea').value = doc.content;
    }
}

function broadcastEdit() {
    const id = document.getElementById('active-doc-select').value;
    const content = document.getElementById('editor-textarea').value;
    if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'edit', id, content }));
    }
}

async function saveDocumentContent() {
    const id = document.getElementById('active-doc-select').value;
    const content = document.getElementById('editor-textarea').value;

    const res = await fetch(`${API_URL}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content })
    });
    const result = await res.json();
    if (result.success) {
        alert('Document version saved successfully!');
        initSystem();
    }
}

function renderActivityLogs() {
    const container = document.getElementById('activity-log-container');
    container.innerHTML = activities.map(a => `
        <div class="flex items-center justify-between py-2 border-b last:border-none">
            <span class="text-sm text-slate-700"><i class="fa-solid fa-circle-info text-sky-600 mr-2"></i> ${a.text}</span>
            <span class="text-xs text-slate-400">${a.time}</span>
        </div>
    `).join('');
}

initSystem();