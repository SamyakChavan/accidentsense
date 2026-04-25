// YOLO detection via backend API
async function mockYOLODetection(imageBase64) {
    try {
        const result = await callBackendAPI(imageBase64);
        return { 
            objects: result.detections || ["vehicle", "accident scene"],
            rawBBoxes: result.detections?.length || 1
        };
    } catch (error) {
        console.error("YOLO detection error:", error);
        // Fallback to mock data if API fails
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve({ 
                    objects: ["damaged sedan", "debris", "accident hotspot"],
                    rawBBoxes: 3 
                });
            }, 800);
        });
    }
}

// LLaMA reasoning via backend API
async function mockLLaMAReasoning(detections, imageData) {
    try {
        const result = await callBackendAPI(imageData);
        return {
            faultParty: result.faultParty || "Undetermined",
            faultReason: result.faultReason || "Analysis complete",
            severity: result.severity || "Medium",
            confidence: result.confidence || 0.85,
            recommendations: result.recommendations || "Emergency services notified",
            faultDistribution: result.faultDistribution || "Further analysis needed"
        };
    } catch (error) {
        console.error("LLaMA reasoning error:", error);
        // Fallback to mock data if API fails
        return new Promise((resolve) => {
            setTimeout(() => {
                const objStr = detections.objects.join(" ").toLowerCase();
                let faultParty = "Undetermined";
                let faultReason = "";
                let severity = "Medium";
                let confidence = 0.82;
                let recommendations = "";

                if (objStr.includes("truck") && objStr.includes("sedan")) {
                    faultParty = "Truck driver (failure to maintain lane)";
                    faultReason = "LLaMA analysis: The truck trajectory indicates improper lane change causing side collision with sedan.";
                    severity = "High";
                    confidence = 0.91;
                    recommendations = "Immediate traffic diversion & medical priority.";
                } else if (objStr.includes("motorcycle")) {
                    faultParty = "Motorcyclist (speeding / lane splitting)";
                    faultReason = "YOLO-LLaMA fusion: Motorcycle entered intersection at high velocity.";
                    severity = "Critical";
                    confidence = 0.88;
                    recommendations = "EMS dispatch immediately, forensic speed analysis required.";
                } else {
                    faultParty = "Shared fault / weather conditions";
                    faultReason = "YOLO detected multiple debris, unclear right-of-way.";
                    severity = "Medium";
                    confidence = 0.76;
                    recommendations = "Both parties share negligence.";
                }

                resolve({ faultParty, faultReason, severity, confidence, recommendations });
            }, 1000);
        });
    }
}

// Main pipeline orchestration
async function runFullPipeline(imageBase64, updateUI) {
    const stepsDiv = document.getElementById("processingSteps");
    if (stepsDiv) stepsDiv.style.display = "block";
    
    const yoloStatus = document.getElementById("yoloStatus");
    const llamaStatus = document.getElementById("llamaStatus");
    const dbStatus = document.getElementById("dbStatus");
    
    if (yoloStatus) yoloStatus.innerHTML = "<i class='fas fa-spinner fa-pulse'></i> detecting objects...";
    if (llamaStatus) llamaStatus.innerHTML = "pending";
    if (dbStatus) dbStatus.innerHTML = "pending";

    try {
        // Step 1: Get analysis from backend
        const apiResult = await callBackendAPI(imageBase64);
        
        if (yoloStatus) yoloStatus.innerHTML = `✔️ ${apiResult.detections?.slice(0, 3).join(', ') || 'Objects detected'}`;
        if (llamaStatus) llamaStatus.innerHTML = `✔️ Fault: ${apiResult.faultParty?.substring(0, 35) || 'Analyzed'}`;
        if (dbStatus) dbStatus.innerHTML = "<i class='fas fa-spinner fa-pulse'></i> storing incident...";

        // Step 2: Prepare analysis object
        const fullAnalysis = {
            objects: apiResult.detections || ["vehicle", "accident scene"],
            faultReason: apiResult.faultReason || "Analysis complete",
            faultParty: apiResult.faultParty || "Undetermined",
            confidence: apiResult.confidence || 0.85,
            severity: apiResult.severity || "Medium",
            recommendations: apiResult.recommendations || "Emergency services notified",
            faultDistribution: apiResult.faultDistribution || "N/A",
            timestamp: new Date().toISOString()
        };
        
        // Step 3: Store in IndexedDB
        await storeIncident(fullAnalysis, imageBase64);
        if (dbStatus) dbStatus.innerHTML = "✔️ stored in AccidentSense DB";
        
        // Step 4: Update UI if callback provided
        if (updateUI) {
            updateUI(fullAnalysis, fullAnalysis.objects);
        }
        
        return { analysis: fullAnalysis, detections: fullAnalysis.objects };
        
    } catch (error) {
        console.error("Pipeline error:", error);
        if (yoloStatus) yoloStatus.innerHTML = "✗ Error in analysis";
        if (llamaStatus) llamaStatus.innerHTML = "✗ Failed";
        if (dbStatus) dbStatus.innerHTML = "✗ Error";
        throw error;
    }
}