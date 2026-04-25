// YOLO detection simulation
async function mockYOLODetection(imageBase64) {
    return new Promise((resolve) => {
        setTimeout(() => {
            const randomSeed = (str) => {
                let hash = 0;
                if (str) {
                    for (let i = 0; i < Math.min(str.length, 100); i++) {
                        hash = ((hash << 5) - hash) + str.charCodeAt(i);
                    }
                }
                return Math.abs(hash % 100) / 100;
            };
            
            const seed = randomSeed(imageBase64);
            let objects = [];
            
            if (seed > 0.3) objects.push("damaged sedan");
            if (seed > 0.5) objects.push("overturned truck");
            if (seed > 0.7) objects.push("motorcycle debris");
            if (seed < 0.4) objects.push("pedestrian near crash");
            if (objects.length === 0) objects = ["collision zone", "scattered glass"];
            objects.push("accident hotspot");
            
            resolve({ objects: [...new Set(objects)], rawBBoxes: 4 });
        }, 800);
    });
}

// LLaMA-inspired reasoning engine
async function mockLLaMAReasoning(detections, imageData) {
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
                faultReason = "LLaMA analysis: The truck trajectory indicates improper lane change causing side collision with sedan. High impact zone detected.";
                severity = "High";
                confidence = 0.91;
                recommendations = "Immediate traffic diversion & medical priority. Truck driver fault due to blind spot negligence.";
            } else if (objStr.includes("motorcycle")) {
                faultParty = "Motorcyclist (speeding / lane splitting)";
                faultReason = "YOLO-LLaMA fusion: Motorcycle entered intersection at high velocity, not yielding to right-of-way. Secondary vehicle present at collision point.";
                severity = "Critical";
                confidence = 0.88;
                recommendations = "EMS dispatch immediately, forensic speed analysis required. Motorcyclist primary at fault.";
            } else if (objStr.includes("pedestrian")) {
                faultParty = "Driver distraction";
                faultReason = "LLaMA reasoning: pedestrian crossing hit by sedan, no skid marks detected → driver inattention. External factors: low visibility conditions?";
                severity = "High";
                confidence = 0.85;
                recommendations = "Driver assistance systems review required. Liability: driver primary fault with contributory negligence.";
            } else if (objStr.includes("overturned")) {
                faultParty = "Rollover - Speed related";
                faultReason = "YOLO detected vehicle overturn, LLaMA suggests excessive speed around curve, loss of control.";
                severity = "Severe";
                confidence = 0.93;
                recommendations = "Critical: Rollover extraction protocols. Driver at fault for unsafe speed.";
            } else {
                faultParty = "Shared fault / weather conditions";
                faultReason = "YOLO detected multiple debris, unclear right-of-way. LLaMA suggests adverse weather & failure to reduce speed by both parties.";
                severity = "Medium";
                confidence = 0.76;
                recommendations = "Both parties share negligence. Dashcam analysis recommended for further clarity.";
            }

            resolve({ faultParty, faultReason, severity, confidence, recommendations });
        }, 1000);
    });
}

// Main pipeline orchestration
async function runFullPipeline(imageBase64, updateUI) {
    const stepsDiv = document.getElementById("processingSteps");
    stepsDiv.style.display = "flex";
    document.getElementById("yoloStatus").innerHTML = "<i class='fas fa-spinner fa-pulse'></i> detecting objects...";
    document.getElementById("llamaStatus").innerHTML = "pending";
    document.getElementById("dbStatus").innerHTML = "pending";

    // YOLO step
    const yoloResult = await mockYOLODetection(imageBase64);
    document.getElementById("yoloStatus").innerHTML = `✔️ ${yoloResult.objects.slice(0,3).join(', ')} ${yoloResult.objects.length > 3 ? '...' : ''}`;
    document.getElementById("llamaStatus").innerHTML = "<i class='fas fa-spinner fa-pulse'></i> reasoning with LLaMA...";

    // LLaMA reasoning
    const llamaOut = await mockLLaMAReasoning(yoloResult, imageBase64);
    document.getElementById("llamaStatus").innerHTML = `✔️ Fault: ${llamaOut.faultParty.substring(0, 35)}`;
    document.getElementById("dbStatus").innerHTML = "<i class='fas fa-spinner fa-pulse'></i> storing incident...";

    // Store in database
    const fullAnalysis = {
        objects: yoloResult.objects,
        faultReason: llamaOut.faultReason,
        faultParty: llamaOut.faultParty,
        confidence: llamaOut.confidence,
        severity: llamaOut.severity,
        recommendations: llamaOut.recommendations,
        timestamp: new Date().toISOString()
    };
    
    await storeIncident(fullAnalysis, imageBase64);
    document.getElementById("dbStatus").innerHTML = "✔️ stored in AccidentSense DB";
    
    return { analysis: fullAnalysis, detections: yoloResult.objects };
}