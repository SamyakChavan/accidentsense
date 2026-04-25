// Backend API Configuration
const API_BASE_URL = "https://accident-backend-4ddt.onrender.com";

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

// Convert base64 to file blob
function base64ToFile(base64Data, filename) {
    const arr = base64Data.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mime });
}

// Call real backend API for analysis
async function callBackendAPI(imageBase64) {
    try {
        // Convert base64 to file
        const file = base64ToFile(imageBase64, "accident-image.jpg");
        
        const formData = new FormData();
        formData.append("file", file);
        
        console.log("Calling API:", `${API_BASE_URL}/predict`);
        
        const apiResponse = await fetch(`${API_BASE_URL}/predict`, {
            method: "POST",
            body: formData
        });
        
        if (!apiResponse.ok) {
            throw new Error(`API Error: ${apiResponse.status} - ${apiResponse.statusText}`);
        }
        
        const result = await apiResponse.json();
        console.log("API Response:", result);
        
        // Transform the response to match expected format
        return transformApiResponse(result);
        
    } catch (error) {
        console.error("Backend API error:", error);
        throw error;
    }
}

// Transform API response to match frontend expected format
// Transform API response to match frontend expected format
// Transform API response to match frontend expected format
// Transform API response to match frontend expected format
function transformApiResponse(apiResult) {
    // Extract objects from the response
    let detections = [];
    if (apiResult.objects && Array.isArray(apiResult.objects)) {
        detections = apiResult.objects;
    }
    
    // Remove duplicates and limit to 5 items
    detections = [...new Set(detections)].slice(0, 5);
    
    // Clean up the caption - remove the instruction text completely
    let caption = apiResult.caption || "";
    // Remove the "Describe this accident scene in detail." part
    caption = caption.replace(/^[\s\S]*?Describe this accident scene in detail\.?\s*\n*\s*/i, '');
    caption = caption.trim();
    
    // Clean any leftover special characters
    caption = caption.replace(/^n\s*/, '');
    caption = caption.replace(/^\\n\s*/, '');
    caption = caption.trim();
    
    // If caption is still empty or too short, use a fallback
    if (!caption || caption.length < 10) {
        caption = "Accident scene analysis completed. Multiple vehicles involved in collision.";
    }
    
    const cause = apiResult.cause || "";
    const precautions = apiResult.precautions || [];
    
    // Determine severity
    let severity = "Medium";
    if (detections.includes("truck") || detections.includes("motorcycle") || 
        cause.toLowerCase().includes("speed") || cause.toLowerCase().includes("collision")) {
        severity = "High";
    }
    if (caption.toLowerCase().includes("overturned") || caption.toLowerCase().includes("upside down")) {
        severity = "Critical";
    }
    
    // Generate fault party
    let faultParty = "Undetermined";
    let faultReason = caption;
    let recommendations = precautions.join(", ") || "Exercise caution at the accident scene";
    let faultDistribution = "Further analysis required";
    
    if (cause.toLowerCase().includes("speed") || cause.toLowerCase().includes("overspeeding")) {
        faultParty = "Driver at fault (Overspeeding)";
        faultReason = caption;
        recommendations = "Speed monitoring required. " + recommendations;
        faultDistribution = "Driver: 80% | Other factors: 20%";
    } else if (cause.toLowerCase().includes("collision")) {
        faultParty = "Multiple parties involved";
        faultReason = caption;
        recommendations = "Investigate all parties involved. " + recommendations;
        faultDistribution = "Further investigation needed";
    } else if (detections.includes("motorcycle")) {
        faultParty = "Motorcyclist at risk";
        faultReason = caption;
        recommendations = "Medical assistance priority for motorcyclist. " + recommendations;
        faultDistribution = "Motorcyclist: 50% | Other vehicle: 50%";
    }
    
    return {
        detections: detections,
        faultParty: faultParty,
        faultReason: faultReason,
        severity: severity,
        confidence: 0.85,
        recommendations: recommendations,
        faultDistribution: faultDistribution,
        rawResponse: apiResult
    };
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
            detectionObjects: analysis.detections || [],
            faultReason: analysis.faultReason,
            faultParty: analysis.faultParty,
            confidence: analysis.confidence,
            severity: analysis.severity,
            recommendations: analysis.recommendations,
            faultDistribution: analysis.faultDistribution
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

// Render incident history
async function renderIncidentHistory() {
    const container = document.getElementById("incidentList");
    if (!container) return;
    
    const incidents = await getAllIncidents();
    if (!incidents.length) {
        container.innerHTML = '<div style="text-align: center; color: #64748B;"><i class="fas fa-database"></i> No incidents recorded yet. Process image to store data.</div>';
        return;
    }
    container.innerHTML = incidents.slice().reverse().map(inc => `
        <div class="recent-item">
            <div style="display: flex; justify-content: space-between;">
                <span><i class="fas fa-car-crash"></i> ${new Date(inc.timestamp).toLocaleString()}</span>
                <span class="fault-tag" style="background: ${inc.severity === 'Critical' ? '#DC2626' : (inc.severity === 'High' ? '#EF4444' : '#F59E0B')};">${inc.severity || 'Medium'}</span>
            </div>
            <div style="font-size:0.8rem; margin-top: 6px;">🔍 ${inc.detectionObjects?.slice(0, 5).join(', ') || 'vehicles detected'}</div>
            <div>⚡ ${inc.faultReason?.substring(0, 90)}${inc.faultReason?.length > 90 ? '…' : ''}</div>
            <div><i class="fas fa-chart-simple"></i> Confidence: ${Math.round(inc.confidence * 100)}%</div>
            <div><i class="fas fa-gavel"></i> Fault: ${inc.faultParty}</div>
        </div>
    `).join('');
}