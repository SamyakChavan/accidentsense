// Database configuration and operations
const DB_NAME = "AccidentSenseDB";
const STORE_NAME = "incidents";
let db = null;

// Initialize IndexedDB
async function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            db = request.result;
            resolve(db);
        };
        request.onupgradeneeded = (event) => {
            const dbRef = event.target.result;
            if (!dbRef.objectStoreNames.contains(STORE_NAME)) {
                const store = dbRef.createObjectStore(STORE_NAME, { keyPath: "id", autoIncrement: true });
                store.createIndex("timestamp", "timestamp", { unique: false });
            }
        };
    });
}

// Store incident record
async function storeIncident(analysis, imageBase64) {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        const record = {
            timestamp: new Date().toISOString(),
            image: imageBase64,
            detectionObjects: analysis.objects,
            faultReason: analysis.faultReason,
            faultParty: analysis.faultParty,
            confidence: analysis.confidence,
            severity: analysis.severity,
            recommendations: analysis.recommendations
        };
        const request = store.add(record);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Fetch all incidents
async function getAllIncidents() {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], "readonly");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
    });
}

// Delete incident (optional feature)
async function deleteIncident(id) {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.delete(id);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

// Render incident history
async function renderIncidentHistory() {
    const container = document.getElementById("incidentList");
    const incidents = await getAllIncidents();
    if (!incidents.length) {
        container.innerHTML = '<div style="text-align: center; color: #64748B;"><i class="fas fa-database"></i> No incidents recorded yet. Process image to store data.</div>';
        return;
    }
    container.innerHTML = incidents.slice().reverse().map(inc => `
        <div class="recent-item">
            <div style="display: flex; justify-content: space-between;">
                <span><i class="fas fa-car-crash"></i> ${new Date(inc.timestamp).toLocaleString()}</span>
                <span class="fault-tag" style="background: #1F3A3F;">${inc.faultParty || 'Unknown'}</span>
            </div>
            <div style="font-size:0.8rem; margin-top: 6px;">🔍 ${inc.detectionObjects?.join(', ') || 'vehicles detected'}</div>
            <div>⚡ ${inc.faultReason?.substring(0, 90)}${inc.faultReason?.length > 90 ? '…' : ''}</div>
            <div><i class="fas fa-chart-simple"></i> Confidence: ${Math.round(inc.confidence * 100)}%</div>
        </div>
    `).join('');
}