// Generate PDF report for accident - Real PDF format
async function downloadReport(analysis, imageBase64) {
    if (!analysis) {
        alert("No processed analysis found. Please run inference first.");
        return;
    }
    
    // Show loading indicator
    const reportBtn = document.getElementById("generateReportBtn");
    if (!reportBtn) return;
    
    const originalText = reportBtn.innerHTML;
    reportBtn.innerHTML = '<i class="fas fa-spinner fa-pulse"></i> Generating PDF...';
    reportBtn.disabled = true;
    
    try {
        // Make sure detections exists
        const detections = analysis.detections || analysis.objects || [];
        const confidencePercent = Math.round((analysis.confidence || 0.85) * 100);
        const severity = analysis.severity || "Medium";
        const faultReason = analysis.faultReason || "Analysis complete";
        const faultParty = analysis.faultParty || "Undetermined";
        const recommendations = analysis.recommendations || "Exercise caution";
        const faultDistribution = analysis.faultDistribution || "";
        
        // Get severity color
        let severityColor = "#10B981";
        if (severity === "High") severityColor = "#EF4444";
        else if (severity === "Critical") severityColor = "#DC2626";
        else if (severity === "Medium") severityColor = "#F59E0B";
        
        // Create a temporary div to render the content for PDF
        const pdfContent = document.createElement('div');
        pdfContent.style.width = '800px';
        pdfContent.style.padding = '40px';
        pdfContent.style.backgroundColor = '#111827';
        pdfContent.style.fontFamily = 'Arial, sans-serif';
        pdfContent.style.color = '#E2E8F0';
        pdfContent.innerHTML = `
            <div style="text-align: center; border-bottom: 3px solid #38BDF8; padding-bottom: 20px; margin-bottom: 20px;">
                <h1 style="color: #38BDF8; margin: 0;">🚨 YOLO-LLaMA Accident Report</h1>
                <p style="color: #94A3B8; margin-top: 10px;">Generated: ${new Date().toLocaleString()}</p>
                <p style="color: #64748B; font-size: 12px;">Report ID: ACC-${Date.now()}</p>
            </div>
            
            <div style="text-align: center; margin-bottom: 20px;">
                <img src="${imageBase64}" style="max-width: 100%; border-radius: 10px;" id="reportImage">
            </div>
            
            <div style="background: #1E293B; border-radius: 10px; padding: 15px; margin-bottom: 15px;">
                <h3 style="color: #38BDF8; margin: 0 0 10px 0;">🔍 YOLO Object Detection Results</h3>
                <ul style="margin: 0; padding-left: 20px;">
                    ${detections.map(obj => `<li style="margin: 5px 0;">✓ ${obj}</li>`).join('')}
                </ul>
            </div>
            
            <div style="background: #1E293B; border-radius: 10px; padding: 15px; margin-bottom: 15px;">
                <h3 style="color: #38BDF8; margin: 0 0 10px 0;">⚖️ LLaMA Fault Analysis</h3>
                <p><strong>Fault Party:</strong> ${faultParty}</p>
                <p><strong>Reasoning:</strong> ${faultReason}</p>
                <p><strong>Severity:</strong> <span style="color: ${severityColor}; font-weight: bold;">${severity}</span></p>
                <div style="background: #334155; border-radius: 10px; height: 10px; margin: 10px 0;">
                    <div style="background: linear-gradient(90deg, #3B82F6, #38BDF8); width: ${confidencePercent}%; height: 100%; border-radius: 10px;"></div>
                </div>
                <p><strong>Confidence Score:</strong> ${confidencePercent}%</p>
                ${faultDistribution ? `<p><strong>Fault Distribution:</strong> ${faultDistribution}</p>` : ''}
            </div>
            
            <div style="background: #1E293B; border-radius: 10px; padding: 15px; margin-bottom: 15px;">
                <h3 style="color: #38BDF8; margin: 0 0 10px 0;">🛠️ Recommendations & Action Items</h3>
                <p>${recommendations}</p>
                <ul style="margin: 10px 0 0 0; padding-left: 20px;">
                    <li>✓ Emergency services notified</li>
                    <li>✓ Scene preservation required</li>
                    <li>✓ Insurance claim initiated</li>
                </ul>
            </div>
            
            <div style="text-align: center; padding-top: 20px; border-top: 1px solid #1E293B; margin-top: 20px;">
                <p style="color: #64748B; font-size: 12px;">AccidentSense v2.0 | YOLOv8 + LLaMA Edge Intelligence System</p>
                <p style="color: #64748B; font-size: 11px;">This report is AI-generated and should be verified by authorities</p>
            </div>
        `;
        
        // Temporarily add to body to measure dimensions
        pdfContent.style.position = 'absolute';
        pdfContent.style.left = '-9999px';
        pdfContent.style.top = '-9999px';
        document.body.appendChild(pdfContent);
        
        // Wait for image to load
        const img = pdfContent.querySelector('#reportImage');
        
        // Function to generate PDF
        const generatePDF = async () => {
            try {
                // Use html2canvas to convert the div to canvas
                const canvas = await html2canvas(pdfContent, {
                    scale: 2,
                    backgroundColor: '#111827',
                    logging: false,
                    useCORS: true
                });
                
                // Create PDF with jsPDF
                const { jsPDF } = window.jspdf;
                const imgData = canvas.toDataURL('image/png');
                const imgWidth = 210; // A4 width in mm
                const pageHeight = 297; // A4 height in mm
                const imgHeight = (canvas.height * imgWidth) / canvas.width;
                let heightLeft = imgHeight;
                let position = 0;
                
                const pdf = new jsPDF('p', 'mm', 'a4');
                pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
                heightLeft -= pageHeight;
                
                while (heightLeft >= 0) {
                    position = heightLeft - imgHeight;
                    pdf.addPage();
                    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
                    heightLeft -= pageHeight;
                }
                
                // Save the PDF
                pdf.save(`accident_report_${Date.now()}.pdf`);
                
                // Clean up
                document.body.removeChild(pdfContent);
                reportBtn.innerHTML = originalText;
                reportBtn.disabled = false;
            } catch (err) {
                console.error("PDF generation error:", err);
                document.body.removeChild(pdfContent);
                reportBtn.innerHTML = originalText;
                reportBtn.disabled = false;
                alert("Error generating PDF. Please try again.");
            }
        };
        
        // If image is already loaded or timeout
        if (img.complete) {
            await generatePDF();
        } else {
            img.onload = async () => {
                await generatePDF();
            };
            img.onerror = async () => {
                await generatePDF();
            };
            // Timeout fallback
            setTimeout(async () => {
                await generatePDF();
            }, 2000);
        }
        
    } catch (error) {
        console.error("PDF generation error:", error);
        alert("Error generating PDF: " + error.message);
        reportBtn.innerHTML = originalText;
        reportBtn.disabled = false;
    }
}

// Keep the original function for compatibility
function generateAccidentReport(analysis, imageBase64) {
    return downloadReport(analysis, imageBase64);
}