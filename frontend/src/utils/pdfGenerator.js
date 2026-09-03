import jsPDF from 'jspdf';

export const generateHealthCardPDF = (user, qrCanvasDataUrl) => {
  const profile = user?.profile || {};
  const healthId = user?.id ? `AM-${user.id.substring(0, 8).toUpperCase()}` : 'N/A';
  
  // Initialize PDF with ID card dimensions (85.60mm x 53.98mm)
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [85.60, 53.98]
  });

  const primaryColor = [16, 185, 129]; // Arogyamitra Green (#10b981)
  const textColor = [31, 41, 55]; // Gray-800
  const lightGray = [156, 163, 175]; // Gray-400

  // ==========================================
  // PAGE 1: FRONT SIDE
  // ==========================================
  
  // Background & Header
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, 85.60, 53.98, 'F');
  
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...primaryColor);
  doc.text("AROGYAMITRA", 5, 8);
  
  doc.setFont("helvetica", "normal");
  doc.setFontSize(5);
  doc.setTextColor(...lightGray);
  doc.text("Healthcare Guidance, Closer to You", 5, 11);
  
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...textColor);
  doc.text("HEALTH ID CARD", 55, 9);
  
  // Line separator
  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.5);
  doc.line(5, 13, 80.60, 13);
  
  // Profile Picture or Placeholder
  if (profile.profile_picture) {
    try {
      // Expecting base64 data url
      doc.addImage(profile.profile_picture, 'JPEG', 5, 16, 20, 25);
      doc.setDrawColor(229, 231, 235);
      doc.rect(5, 16, 20, 25); // Border around image
    } catch (e) {
      doc.setFillColor(243, 244, 246);
      doc.rect(5, 16, 20, 25, 'F');
      doc.setTextColor(...lightGray);
      doc.setFontSize(6);
      doc.text("No Photo", 9, 29);
    }
  } else {
    doc.setFillColor(243, 244, 246);
    doc.rect(5, 16, 20, 25, 'F');
    doc.setTextColor(...lightGray);
    doc.setFontSize(6);
    doc.text("No Photo", 9, 29);
  }

  // Demographics
  let startY = 19;
  const lineSpacing = 4;
  
  doc.setFontSize(6);
  doc.setTextColor(...lightGray);
  doc.text("Name:", 28, startY);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...textColor);
  doc.text(profile.full_name || "Not provided", 40, startY);
  
  startY += lineSpacing;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...lightGray);
  doc.text("Health ID:", 28, startY);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...primaryColor);
  doc.text(healthId, 40, startY);
  
  startY += lineSpacing;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...lightGray);
  doc.text("DOB:", 28, startY);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...textColor);
  doc.text(profile.date_of_birth || "Not provided", 40, startY);
  
  startY += lineSpacing;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...lightGray);
  doc.text("Gender:", 28, startY);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...textColor);
  doc.text(profile.gender || "Not provided", 40, startY);
  
  startY += lineSpacing;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...lightGray);
  doc.text("Blood Group:", 28, startY);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...textColor);
  doc.text(profile.blood_group || "Not provided", 45, startY);
  
  // QR Code
  if (qrCanvasDataUrl) {
    try {
      doc.addImage(qrCanvasDataUrl, 'PNG', 62, 16, 20, 20);
      doc.setFontSize(4);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...lightGray);
      doc.text("Scan for Health Profile", 63.5, 38);
    } catch (e) {
      console.error("QR Code rendering failed", e);
    }
  }

  // Footer / Emergency
  doc.setFillColor(249, 250, 251);
  doc.rect(0, 43, 85.60, 11, 'F');
  
  doc.setFont("helvetica", "bold");
  doc.setFontSize(5);
  doc.setTextColor(239, 68, 68); // Red
  doc.text("Emergency Contact:", 5, 47);
  
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...textColor);
  doc.text("Not provided", 5, 50); 
  
  doc.setFontSize(5);
  doc.setTextColor(...lightGray);
  const today = new Date().toLocaleDateString();
  doc.text(`Issue Date: ${today}`, 60, 50);

  // ==========================================
  // PAGE 2: BACK SIDE
  // ==========================================
  doc.addPage([85.60, 53.98], 'landscape');
  
  // Background
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, 85.60, 53.98, 'F');
  
  // Header
  doc.setFillColor(...primaryColor);
  doc.rect(0, 0, 85.60, 8, 'F');
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text("IMPORTANT INSTRUCTIONS", 23, 5.5);
  
  // Security Section (Centered)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(...primaryColor);
  doc.text("SECURE HEALTH ACCESS", 5, 15);
  
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6);
  doc.setTextColor(...textColor);
  const textLines = doc.splitTextToSize("This card provides authorized access to your Arogyamitra health information. Keep your Health ID and QR code safe.", 75);
  doc.text(textLines, 5, 20);
  
  doc.setFont("helvetica", "bold");
  doc.setTextColor(239, 68, 68); // Red
  doc.text("INSTRUCTIONS:", 5, 30);
  
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...textColor);
  const instrLines = doc.splitTextToSize("1. Present this card to authorized providers for easy access.\n2. Do not share your QR code publicly.\n3. Report loss immediately to Arogyamitra support.", 75);
  doc.text(instrLines, 5, 34);
  
  // Footer
  doc.setFillColor(249, 250, 251);
  doc.rect(0, 46, 85.60, 8, 'F');
  
  doc.setFontSize(5);
  doc.setTextColor(...primaryColor);
  doc.text("www.arogyamitra.in", 5, 51);
  
  doc.setTextColor(...lightGray);
  // ASCII fallback for Hindi/Telugu since standard jsPDF fonts do not support them
  doc.text("English | Hindi | Telugu", 35, 51); 

  doc.save(`Arogyamitra_Health_Card_${healthId}.pdf`);
};
