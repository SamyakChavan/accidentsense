// Generate HTML report for accident
function generateAccidentReport(analysis, imageBase64) {
    if (!analysis) {
        alert("No accident analysis found. Please run YOLO-LLaMA processing first.");
        return null;
    }
    
    const reportHTML = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <title>AccidentSense Report - ${new Date().toLocaleDateString()}</title>
            <style>
                * {
                    margin: 0;
                    padding: 0;
                    box-sizing: border-box;
                }
                body {
                    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                    background: linear-gradient(135deg, #0A0F1E 0%, #0F172A 100%);
                    color: #E2E8F0;
                    padding: 2rem;
                }
                .report-container {
                    max-width: 900px;
                    margin: 0 auto;
                    background: #111827;
                    border-radius: 28px;
                    overflow: hidden;
                    box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5);
                }
                .report-header {
                    background: linear-gradient(95deg, #1E2A4F, #0F1A2F);
                    padding: 2rem;
                    text-align: center;
                    border-bottom: 3px solid #38BDF8;
                }
                .report-header h1 {
                    color: #38BDF8;
                    font-size: 2rem;
                    margin-bottom: 0.5rem;
                }
                .report-content {
                    padding: 2rem;
                }
                .image-section {
                    text-align: center;
                    margin-bottom: 2rem;
                    background: #0F172A;
                    border-radius: 16px;
                    padding: 1rem;
                }
                .image-section img {
                    max-width: 100%;
                    border-radius: 16px;
                    box-shadow: 0 10px 25px rgba(0,0,0,0.3);
                }
                .info-card {
                    background: #1E293B;
                    border-radius: 16px;
                    padding: 1.2rem;
                    margin-bottom: 1.2rem;
                }
                .info-card h3 {
                    color: #38BDF8;
                    margin-bottom: 0.8rem;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }
                .severity-badge {
                    display: inline-block;
                    padding: 0.3rem 1rem;
                    border-radius: 20px;
                    font-weight: 600;
                    font-size: 0.85rem;
                }
                .severity-High { background: #DC2626; }
                .severity-Critical { background: #991B1B; }
                .severity-Medium { background: #D97706; }
                .severity-Severe { background: #7F1D1D; }
                .confidence-bar {
                    background: #334155;
                    border-radius: 12px;
                    height: 12px;
                    overflow: hidden;
                    margin: 0.8rem 0;
                }
                .confidence-fill {
                    background: linear-gradient(90deg, #3B82F6, #38BDF8);
                    height: 100%;
                    transition: width 0.3s ease;
                }
                .footer {
                    background: #0F172A;
                    padding: 1.5rem;
                    text-align: center;
                    font-size: 0.8rem;
                    color: #64748B;
                    border-top: 1px solid #1E293B;
                }
                ul {
                    padding-left: 1.5rem;
                    margin-top: 0.5rem;
                }
                li {
                    margin: 0.4rem 0;
                }
            </style>
        </head>
        <body>
            <div class="report-container">
                <div class="report-header">
                    <h1>🚨 YOLO-LLaMA Accident Report</h1>
                    <p>Generated: ${new Date().toLocaleString()}</p>
                    <p style="font-size: 0.85rem;">Report ID: ACC-${Date.now()}</p>
                </div>
                <div class="report-content">
                    <div class="image-section">
                        <h3 style="margin-bottom: 0.8rem;">📸 Scene Image</h3>
                        <img src="${imageBase64}" alt="Accident scene">
                    </div>
                    
                    <div class="info-card">
                        <h3>🔍 YOLO Object Detection Results</h3>
                        <ul>
                            ${analysis.objects.map(obj => `<li>✓ ${obj}</li>`).join('')}
                        </ul>
                    </div>
                    
                    <div class="info-card">
                        <h3>⚖️ LLaMA Fault Analysis</h3>
                        <p><strong>Fault Party:</strong> ${analysis.faultParty}</p>
                        <p><strong>Reasoning:</strong> ${analysis.faultReason}</p>
                        <p><strong>Severity:</strong> <span class="severity-badge severity-${analysis.severity}">${analysis.severity}</span></p>
                        <div class="confidence-bar">
                            <div class="confidence-fill" style="width: ${Math.round(analysis.confidence * 100)}%;"></div>
                        </div>
                        <p><strong>Confidence Score:</strong> ${Math.round(analysis.confidence * 100)}%</p>
                    </div>
                    
                    <div class="info-card">
                        <h3>🛠️ Recommendations & Action Items</h3>
                        <p>${analysis.recommendations}</p>
                        <ul style="margin-top: 0.8rem;">
                            <li>✓ Emergency services notified</li>
                            <li>✓ Scene preservation required</li>
                            <li>✓ Insurance claim initiated</li>
                        </ul>
                    </div>
                </div>
                <div class="footer">
                    <p>AccidentSense v2.0 | YOLOv8 + LLaMA Edge Intelligence System</p>
                    <p>This report is AI-generated and should be verified by authorities</p>
                </div>
            </div>
        </body>
        </html>
    `;
    
    return reportHTML;
}

// Download report as HTML file
function downloadReport(analysis, imageBase64) {
    const reportHTML = generateAccidentReport(analysis, imageBase64);
    if (!reportHTML) return;
    
    const blob = new Blob([reportHTML], { type: "text/html" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = `accident_report_${Date.now()}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}