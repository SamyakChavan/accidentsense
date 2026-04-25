// Main application controller
let currentImageData = null;
let currentAnalysis = null;

// Update analysis panel UI
function updateAnalysisUI(analysis, detectionsList) {
    const panel = document.getElementById("analysisPanel");
    const confPercent = Math.round(analysis.confidence * 100);
    panel.innerHTML = `
        <div class="analysis-card">
            <div style="display: flex; justify-content: space-between; flex-wrap: wrap;">
                <span><i class="fas fa-car-side"></i> <strong>YOLO Detections:</strong> ${detectionsList.join(', ')}</span>
                <span class="fault-tag" style="background: #2c3e66;">severity: ${analysis.severity}</span>
            </div>
            <div style="margin: 12px 0;">
                <div><i class="fas fa-gavel"></i> <strong>Fault Attribution (LLaMA):</strong> ${analysis.faultParty}</div>
                <div style="background:#0F172A; padding: 10px; border-radius: 14px; margin-top: 10px;">
                    <i class="fas fa-microphone-alt"></i> Reasoning: ${analysis.faultReason}
                </div>
                <div class="confidence-bar" style="margin: 12px 0 5px 0;">
                    <div class="confidence-fill" style="width: ${confPercent}%;"></div>
                </div>
                <div>Confidence score: ${confPercent}% &nbsp;|&nbsp; <i class="fas fa-clipboard-list"></i> Recommendation: ${analysis.recommendations}</div>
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
    
    uploadTrigger.addEventListener("click", () => fileInput.click());
    
    fileInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (ev) => {
                currentImageData = ev.target.result;
                previewContainer.innerHTML = `<img src="${currentImageData}" class="preview-img" alt="preview">`;
                processBtn.disabled = false;
                document.getElementById("analysisPanel").innerHTML = `<div style="text-align: center; padding: 1rem;"><i class="fas fa-spinner"></i> New image ready. Press 'Run YOLO-LLaMA Inference'.</div>`;
                document.getElementById("processingSteps").style.display = "none";
                generateBtn.disabled = true;
                currentAnalysis = null;
            };
            reader.readAsDataURL(file);
        }
    });
}

// Initialize application
async function initApp() {
    setupImageUpload();
    await initDB();
    await renderIncidentHistory();
    
    const processBtn = document.getElementById("processBtn");
    const generateBtn = document.getElementById("generateReportBtn");
    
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
            await renderIncidentHistory();
            generateBtn.disabled = false;
        } catch (err) {
            console.error("Pipeline error:", err);
            alert("Inference error. Please try again.");
        } finally {
            processBtn.disabled = false;
            processBtn.innerHTML = '<i class="fas fa-play"></i> Run YOLO-LLaMA Inference';
        }
    });
    
    generateBtn.addEventListener("click", () => {
        if (currentAnalysis && currentImageData) {
            downloadReport(currentAnalysis, currentImageData);
        } else {
            alert("No processed analysis found. Please run inference first.");
        }
    });
}

// Start the application when DOM is loaded
document.addEventListener("DOMContentLoaded", initApp);