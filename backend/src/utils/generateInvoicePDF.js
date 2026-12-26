import PDFDocument from "pdfkit";

export function generateInvoicePDF(invoice, res) {
  const doc = new PDFDocument({ size: "A4", margin: 50 });

  const filename = `${invoice.number || "facture"}.pdf`;

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${filename}"`
  );

  doc.pipe(res);

  const client = invoice.client || {};

  const money = (amount) =>
    `${Number(amount || 0).toFixed(2)} ${invoice.currency || "EUR"}`;

  const date = (value) =>
    value ? new Date(value).toLocaleDateString("fr-FR") : "-";

  doc.fontSize(24).text("FACTURE", { align: "center" });
  doc.moveDown();

  doc.fontSize(12);
  doc.text(`Numéro : ${invoice.number}`);
  doc.text(`Date : ${date(invoice.issueDate)}`);
  doc.text(`Échéance : ${date(invoice.dueDate)}`);

  doc.moveDown();
  doc.fontSize(15).text("Informations client");
  doc.fontSize(11);
  doc.text(`Nom : ${client.name || "-"}`);
  doc.text(`Email : ${client.email || "-"}`);
  doc.text(`Téléphone : ${client.phone || "-"}`);

  doc.moveDown();
  doc.fontSize(15).text("Détails de la facture");
  doc.moveDown(0.5);

  doc.fontSize(10);

  invoice.items.forEach((item, index) => {
    doc.text(
      `${index + 1}. ${item.description} | Quantité : ${item.quantity} | Prix : ${money(item.unitPrice)}`
    );
    doc.text(`   TVA : ${item.taxRate || 0}%`);
    doc.moveDown(0.5);
  });

  doc.moveDown();
  doc.fontSize(11);
  doc.text(`Sous-total : ${money(invoice.subtotal)}`);
  doc.text(`TVA : ${money(invoice.taxTotal)}`);
  doc.fontSize(16).text(`TOTAL : ${money(invoice.total)}`);

  doc.moveDown();
  doc.fontSize(11);
  doc.text(`Montant payé : ${money(invoice.amountPaid)}`);
  doc.text(`Reste à payer : ${money(invoice.total - invoice.amountPaid)}`);

  if (invoice.notes) {
    doc.moveDown();
    doc.text(`Notes : ${invoice.notes}`);
  }

  doc.moveDown(2);
  doc.fontSize(9).text("Merci pour votre confiance.", {
    align: "center"
  });

  doc.end();
}