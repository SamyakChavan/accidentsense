// Add this at the VERY TOP of app.js
// Prevent app.js from overriding sidebar navigation
if (typeof window !== 'undefined') {
    // Store original functions if needed
    console.log("app.js loaded - preserving sidebar functionality");
}
// Main application controller
let currentImageData = null;
let currentAnalysis = null;

// Update analysis panel UI (enhanced version)
function updateAnalysisUI(analysis, detectionsList) {
    const panel = document.getElementById("analysisPanel");
    if (!panel) return;
    
    const confPercent = Math.round((analysis.confidence || 0.85) * 100);
    
    let severityColor = "#10B981";
    if (analysis.severity === "High") severityColor = "#EF4444";
    else if (analysis.severity === "Critical") severityColor = "#DC2626";
    else if (analysis.severity === "Medium") severityColor = "#F59E0B";
    
    // Create detection tags
    const detectionTags = detectionsList.map(d => 
        `<span style="background: rgba(56,189,248,0.2); border:1px solid #38BDF8; padding:0.3rem 0.8rem; border-radius:2rem; font-size:0.8rem; display:inline-block; margin:0.2rem;">${d}</span>`
    ).join('');
    
    panel.innerHTML = `
        <div class="analysis-card">
            <div style="display: flex; justify-content: space-between; flex-wrap: wrap; margin-bottom: 1rem;">
                <span><i class="fas fa-car-side"></i> <strong>YOLO Detections:</strong></span>
                <span class="fault-tag" style="background: ${severityColor};">severity: ${analysis.severity}</span>
            </div>
            <div style="margin: 8px 0 16px 0;">
                ${detectionTags}
            </div>
            <div style="margin: 12px 0;">
                <div><i class="fas fa-gavel"></i> <strong>Fault Attribution:</strong> ${analysis.faultParty}</div>
                <div style="background:#0F172A; padding: 10px; border-radius: 14px; margin-top: 10px;">
                    <i class="fas fa-microphone-alt"></i> <strong>Analysis:</strong><br>
                    ${analysis.faultReason}
                </div>
                ${analysis.faultDistribution ? `<div style="margin-top: 8px;"><i class="fas fa-chart-pie"></i> <strong>Fault Distribution:</strong> ${analysis.faultDistribution}</div>` : ''}
                <div class="confidence-bar" style="margin: 12px 0 5px 0;">
                    <div class="confidence-fill" style="width: ${confPercent}%;"></div>
                </div>
                <div><i class="fas fa-chart-line"></i> Confidence score: ${confPercent}%</div>
                <div style="margin-top: 10px;"><i class="fas fa-clipboard-list"></i> <strong>Recommendations:</strong> ${analysis.recommendations}</div>
            </div>
            <div><i class="fas fa-database"></i> Incident logged at ${new Date().toLocaleTimeString()}</div>
        </div>
    `;
}
// Handle image upload
function setupImageUpload() {
    const fileInput = document.getElementById("imageInput");
    const uploadTrigger = document.getElementById("uploadTrigger");
    const previewContainer = document.getElementById("previewContainer");
    const processBtn = document.getElementById("processBtn");
    const generateBtn = document.getElementById("generateReportBtn");
    
    if (!fileInput || !uploadTrigger) return;
    
    uploadTrigger.addEventListener("click", () => fileInput.click());
    
    fileInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (ev) => {
                currentImageData = ev.target.result;
                if (previewContainer) {
                    previewContainer.innerHTML = `<img src="${currentImageData}" class="preview-img" alt="preview">`;
                }
                if (processBtn) processBtn.disabled = false;
                const analysisPanel = document.getElementById("analysisPanel");
                if (analysisPanel) {
                    analysisPanel.innerHTML = `<div style="text-align: center; padding: 1rem;"><i class="fas fa-check-circle"></i> New image ready. Press 'Run YOLO-LLaMA Inference'.</div>`;
                }
                const processingSteps = document.getElementById("processingSteps");
                if (processingSteps) processingSteps.style.display = "none";
                if (generateBtn) generateBtn.disabled = true;
                currentAnalysis = null;
            };
            reader.readAsDataURL(file);
        }
    });
}

// Reset analysis
window.resetAnalysis = function() {
    currentImageData = null;
    currentAnalysis = null;
    const imageInput = document.getElementById("imageInput");
    const previewContainer = document.getElementById("previewContainer");
    const processBtn = document.getElementById("processBtn");
    const generateBtn = document.getElementById("generateReportBtn");
    const analysisPanel = document.getElementById("analysisPanel");
    
    if (imageInput) imageInput.value = "";
    if (previewContainer) previewContainer.innerHTML = "";
    if (processBtn) processBtn.disabled = true;
    if (generateBtn) generateBtn.disabled = true;
    if (analysisPanel) {
        analysisPanel.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: #94A3B8;">
                <i class="fas fa-road" style="font-size: 3rem; margin-bottom: 1rem;"></i>
                <p>Upload an image and run analysis</p>
            </div>
        `;
    }
    if (typeof renderIncidentHistory === 'function') {
        renderIncidentHistory();
    }
};

// Initialize application
async function initApp() {
    console.log("Initializing app...");
    
    // Setup image upload
    setupImageUpload();
    
    const processBtn = document.getElementById("processBtn");
    const generateBtn = document.getElementById("generateReportBtn");
    
    if (processBtn) {
        processBtn.addEventListener("click", async () => {
            if (!currentImageData) {
                alert("Please upload an accident image first.");
                return;
            }
            
            processBtn.disabled = true;
            processBtn.innerHTML = '<i class="fas fa-spinner fa-pulse"></i> Processing YOLO-LLaMA...';
            
            try {
                const result = await runFullPipeline(currentImageData, updateAnalysisUI);
                currentAnalysis = result.analysis;
                updateAnalysisUI(currentAnalysis, result.detections);
                if (typeof renderIncidentHistory === 'function') {
                    await renderIncidentHistory();
                }
                if (generateBtn) generateBtn.disabled = false;
            } catch (err) {
                console.error("Pipeline error:", err);
                alert("Inference error: " + err.message + "\n\nMake sure the backend API is running at " + API_BASE_URL);
                const analysisPanel = document.getElementById("analysisPanel");
                if (analysisPanel) {
                    analysisPanel.innerHTML = `
                        <div style="text-align: center; padding: 2rem; color: #EF4444;">
                            <i class="fas fa-exclamation-triangle" style="font-size: 3rem; margin-bottom: 1rem;"></i>
                            <p>Analysis Failed</p>
                            <p style="font-size: 0.8rem;">${err.message}</p>
                        </div>
                    `;
                }
            } finally {
                processBtn.disabled = false;
                processBtn.innerHTML = '<i class="fas fa-play"></i> Run YOLO-LLaMA Inference';
            }
        });
    }
    
    // In app.js, replace the generateBtn event listener with this:
    // In app.js, replace the generateBtn event listener with:
    if (generateBtn) {
        generateBtn.addEventListener("click", () => {
            if (currentAnalysis && currentImageData) {
                // This will download a real PDF file
                downloadReport(currentAnalysis, currentImageData);
            } else {
                alert("No processed analysis found. Please run inference first.");
            }
        });
    }
    
    // Initialize database and load history
    try {
        if (typeof initDB === 'function') {
            await initDB();
        }
        if (typeof renderIncidentHistory === 'function') {
            await renderIncidentHistory();
        }
    } catch (error) {
        console.error("Error loading history:", error);
    }
}

// Check authentication on page load - but don't redirect if already on login page
document.addEventListener("DOMContentLoaded", () => {
    // Only check auth if not on login page
    if (!window.location.pathname.includes('login.html')) {
        // Check if user is logged in
        auth.onAuthStateChanged((user) => {
            if (!user) {
                // Not logged in, redirect to login
                window.location.href = 'login.html';
            } else {
                // Logged in, initialize app
                console.log("User authenticated:", user.email);
                initApp();
            }
        });
    }
});