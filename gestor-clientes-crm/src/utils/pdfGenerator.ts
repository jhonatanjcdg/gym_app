import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { SoftwareClient, ClientPayment, VendorProfileConfig } from '../types';

export function formatCOP(value: number): string {
  return `$${Math.round(value || 0).toLocaleString('es-CO')}`;
}

export function getPlanModelLabel(model: SoftwareClient['planModel']): string {
  switch (model) {
    case 'suscripcion_mensual':
      return 'Suscripción Mensual';
    case 'suscripcion_anual':
      return 'Suscripción Anual';
    case 'pago_unico':
      return 'Licencia Pago Único (Vitalicia)';
    case 'demo_prueba':
      return 'Demo / Prueba Temporal';
  }
}

/**
 * Genera un Certificado de Licencia + Cuenta de Cobro Oficial en PDF para entregar al gimnasio cliente
 */
export function generateClientLicenseAndInvoicePdf(
  client: SoftwareClient,
  vendor: VendorProfileConfig
) {
  const doc = new jsPDF();

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 42, 'F');

  doc.setTextColor(52, 211, 153);
  doc.setFontSize(19);
  doc.setFont('helvetica', 'bold');
  doc.text(vendor.vendorName.toUpperCase() || 'TITAN PULSE SOFTWARE', 14, 18);

  doc.setTextColor(226, 232, 240);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`CERTIFICADO DE LICENCIA DE SOFTWARE & ESTADO DE CUENTA`, 14, 26);
  doc.text(
    `Proveedor ID/NIT: ${vendor.vendorNitOrId || 'N/A'}  •  Soporte WhatsApp: ${vendor.vendorPhone || 'N/A'}`,
    14,
    33
  );

  // License Key Box
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(16, 185, 129);
  doc.roundedRect(14, 50, 182, 24, 3, 3, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('SERIAL DE LICENCIA AUTORIZADA (TITAN PULSE GYM OS):', 20, 58);

  doc.setTextColor(5, 150, 105);
  doc.setFontSize(15);
  doc.setFont('courier', 'bold');
  doc.text(client.licenseKey, 20, 68);

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(`Versión Instalada: ${client.installedVersion}`, 140, 58);
  doc.text(`Equipos Autorizados: ${client.authorizedPcs} PC(s)`, 140, 66);

  // Client Details Table
  autoTable(doc, {
    startY: 82,
    head: [['DATOS DEL CLIENTE (GIMNASIO)', 'DETALLE DE LA LICENCIA CONTRATADA']],
    body: [
      [
        `Gimnasio: ${client.gymName}\nNIT / C.C: ${client.nit}\nRepresentante: ${client.ownerName}\nTeléfono: ${client.phone}\nCiudad / Dirección: ${client.city} - ${client.address}`,
        `Modalidad: ${getPlanModelLabel(client.planModel)}\nFecha de Instalación: ${client.installDate}\nPróximo Corte / Renovación: ${client.nextBillingDate}\nSincronización Cloud: ${client.includesCloud ? 'Incluida' : 'Modo Local Offline'}\nEstado Actual: ${client.status.toUpperCase()}`,
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [30, 41, 59], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 9, cellPadding: 5, textColor: [30, 41, 59] },
  });

  const afterClientY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // Financial Summary Table
  autoTable(doc, {
    startY: afterClientY,
    head: [['CONCEPTO COMERCIAL', 'VALOR PACTADO', 'TOTAL PAGADO', 'SALDO PENDIENTE']],
    body: [
      [
        `Licencia Software Titan Pulse Gym - ${getPlanModelLabel(client.planModel)}\n${client.pendingBalanceNote || ''}`,
        formatCOP(client.agreedPrice),
        formatCOP(client.totalPaid),
        formatCOP(client.pendingBalance),
      ],
    ],
    theme: 'striped',
    headStyles: { fillColor: [16, 185, 129], textColor: [15, 23, 42], fontStyle: 'bold', fontSize: 9 },
    bodyStyles: { fontSize: 10, fontStyle: 'bold', cellPadding: 5 },
  });

  const afterFinanceY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;

  // Payment Channels Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(14, afterFinanceY, 182, 26, 2, 2, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('MEDIOS DE PAGO AUTORIZADOS PARA RENOVACIONES O SALDOS PENDIENTES:', 19, afterFinanceY + 8);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  doc.text(vendor.paymentAccountsText || 'Efectivo, Nequi, Daviplata o Transferencia Bancaria', 19, afterFinanceY + 15);
  doc.text(`Fecha de emisión del documento: ${new Date().toLocaleDateString('es-CO')}`, 19, afterFinanceY + 21);

  doc.save(`Licencia_Cuenta_${client.gymName.replace(/\s+/g, '_')}.pdf`);
}

/**
 * Genera el Reporte Financiero Completo de todos tus clientes y pagos recibidos
 */
export function generateVendorFinancialReportPdf(
  clients: SoftwareClient[],
  payments: ClientPayment[],
  vendor: VendorProfileConfig
) {
  const doc = new jsPDF();

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 35, 'F');

  doc.setTextColor(52, 211, 153);
  doc.setFontSize(17);
  doc.setFont('helvetica', 'bold');
  doc.text(`REPORTE CONTABLE & CARTERA DE CLIENTES - ${vendor.vendorName}`, 14, 16);

  doc.setTextColor(203, 213, 225);
  doc.setFontSize(9);
  doc.text(`Generado el: ${new Date().toLocaleString('es-CO')}  •  Total Clientes: ${clients.length}`, 14, 25);

  const totalCollected = payments.reduce((sum, p) => sum + p.amount, 0);
  const totalReceivable = clients.reduce((sum, c) => sum + (c.pendingBalance || 0), 0);

  autoTable(doc, {
    startY: 42,
    head: [['GIMNASIO CLIENTE', 'DUEÑO / TEL', 'MODELO', 'PRÓX. COBRO', 'PAGADO', 'DEUDA PENDIENTE']],
    body: clients.map(c => [
      c.gymName,
      `${c.ownerName}\n${c.phone}`,
      getPlanModelLabel(c.planModel),
      c.planModel === 'pago_unico' ? 'Vitalicia' : c.nextBillingDate,
      formatCOP(c.totalPaid),
      formatCOP(c.pendingBalance),
    ]),
    foot: [['TOTALES GENERALES', '', '', '', formatCOP(totalCollected), formatCOP(totalReceivable)]],
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    footStyles: { fillColor: [16, 185, 129], textColor: [15, 23, 42], fontStyle: 'bold', fontSize: 9 },
  });

  const nextY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  autoTable(doc, {
    startY: nextY,
    head: [['RECIBO', 'FECHA', 'GIMNASIO CLIENTE', 'CONCEPTO', 'MÉTODO', 'MONTO']],
    body: payments.map(p => [
      p.receiptNumber,
      new Date(p.date).toLocaleDateString('es-CO'),
      p.gymName,
      p.concept,
      p.paymentMethod,
      formatCOP(p.amount),
    ]),
    theme: 'striped',
    headStyles: { fillColor: [30, 41, 59], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 8 },
  });

  doc.save(`Reporte_Comercial_Clientes_Software_${new Date().toISOString().split('T')[0]}.pdf`);
}
