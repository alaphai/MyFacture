
import PDFDocument from "pdfkit";

export function generateQuotePDF(quote, res) {
  const doc = new PDFDocument({
    size: "A4",
    margin: 50
  });

  const filename = `${quote.number || "devis"}.pdf`;

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${filename}"`
  );

  doc.pipe(res);

  const client = quote.client || {};

  const formatMoney = (amount) =>
    `${Number(amount || 0).toFixed(2)} ${quote.currency || "EUR"}`;

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleDateString("fr-FR")
      : "-";

  // EN-TÊTE
  doc
    .fontSize(26)
    .fillColor("#142b4a")
    .font("Helvetica-Bold")
    .text("DEVIS", 50, 50);

  doc
    .fontSize(11)
    .fillColor("#64748b")
    .font("Helvetica")
    .text(`Numéro : ${quote.number}`, 50, 90)
    .text(`Date : ${formatDate(quote.issueDate)}`, 50, 108)
    .text(`Valable jusqu'au : ${formatDate(quote.validUntil)}`, 50, 126);

  // INFORMATIONS CLIENT
  doc
    .fontSize(12)
    .fillColor("#142b4a")
    .font("Helvetica-Bold")
    .text("CLIENT", 330, 90);

  doc
    .fontSize(10)
    .fillColor("#475569")
    .font("Helvetica")
    .text(client.name || client.companyName || "Client", 330, 110)
    .text(client.email || "", 330, 126)
    .text(client.phone || "", 330, 142)
    .text(client.address || "", 330, 158);

  // TABLEAU
  const tableTop = 220;

  doc
    .rect(50, tableTop, 495, 28)
    .fill("#142b4a");

  doc
    .fillColor("#ffffff")
    .font("Helvetica-Bold")
    .fontSize(9)
    .text("DÉSIGNATION", 60, tableTop + 9)
    .text("QTÉ", 300, tableTop + 9)
    .text("PRIX UNIT.", 350, tableTop + 9)
    .text("TOTAL", 455, tableTop + 9);

  let y = tableTop + 38;

  doc.font("Helvetica").fontSize(9);

  for (const item of quote.items || []) {
    if (y > 680) {
      doc.addPage();
      y = 60;
    }

    const lineTotal =
      Number(item.quantity || 0) * Number(item.unitPrice || 0);

    doc
      .fillColor("#334155")
      .text(item.description || "", 60, y, { width: 220 })
      .text(String(item.quantity), 300, y)
      .text(formatMoney(item.unitPrice), 350, y)
      .text(formatMoney(lineTotal), 455, y);

    y += 28;
  }

  // TOTAUX
  y += 20;

  doc
    .moveTo(340, y)
    .lineTo(545, y)
    .strokeColor("#cbd5e1")
    .stroke();

  y += 15;

  doc
    .fontSize(10)
    .fillColor("#475569")
    .text("Sous-total :", 350, y)
    .text(formatMoney(quote.subtotal), 455, y);

  y += 20;

  doc
    .text("Taxes :", 350, y)
    .text(formatMoney(quote.taxTotal), 455, y);

  y += 25;

  doc
    .font("Helvetica-Bold")
    .fontSize(13)
    .fillColor("#142b4a")
    .text("TOTAL :", 350, y)
    .text(formatMoney(quote.total), 455, y);

  // NOTES
  if (quote.notes) {
    y += 55;

    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor("#142b4a")
      .text("Notes :", 50, y);

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#475569")
      .text(quote.notes, 50, y + 18, { width: 490 });
  }

  // PIED DE PAGE
  doc
    .fontSize(8)
    .fillColor("#94a3b8")
    .text(
      "Merci pour votre confiance.",
      50,
      780,
      { align: "center", width: 495 }
    );

  doc.end();
}
