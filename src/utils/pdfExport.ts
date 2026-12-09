import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Member, Transaction, CheckInRecord, GymEquipment } from '../types';
import { formatCurrency, formatDate, formatDateTime } from './formatters';

// Estilo de encabezado institucional común para todos los PDFs
function addPdfHeader(doc: jsPDF, title: string, subtitle?: string) {
  const pageWidth = doc.internal.pageSize.getWidth();

  // Barra de acento esmeralda superior
  doc.setFillColor(16, 185, 129);
  doc.rect(0, 0, pageWidth, 5, 'F');

  // Encabezado institucional
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text('TITAN PULSE', 14, 18);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text('SISTEMA DE GESTIÓN Y CONTROL DE ACCESO PARA GIMNASIOS', 14, 23);

  // Título del reporte
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(title, 14, 33);

  if (subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(subtitle, 14, 38);
  }

  // Fecha de emisión al lado derecho
  const dateStr = `Fecha: ${new Date().toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })}`;
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(dateStr, pageWidth - 14, 18, { align: 'right' });

  // Línea divisoria elegante
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(14, 42, pageWidth - 14, 42);
}

function addPdfFooter(doc: jsPDF) {
  const pageCount = (doc as any).internal.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.setDrawColor(226, 232, 240);
    doc.line(14, pageHeight - 12, pageWidth - 14, pageHeight - 12);
    doc.text('Titan Pulse Gym Management OS • Documento Oficial Confidencial', 14, pageHeight - 7);
    doc.text(`Página ${i} de ${pageCount}`, pageWidth - 14, pageHeight - 7, { align: 'right' });
  }
}

/**
 * 1. Exportar Lista Completa de Socios en PDF
 */
export function exportMembersPdf(members: Member[]) {
  const doc = new jsPDF('landscape');
  addPdfHeader(
    doc,
    'REPORTE GENERAL DE SOCIOS Y MEMBRESÍAS',
    `Total registrados: ${members.length} socios | Activos: ${members.filter(m => m.status === 'activo').length}`
  );

  const tableRows = members.map((m, idx) => [
    idx + 1,
    m.name,
    m.documentId,
    m.phone,
    m.planType.toUpperCase(),
    m.planType === 'tiquetera'
      ? `${m.remainingCredits ?? 0} / ${m.totalCredits ?? 0} créditos`
      : `${formatDate(m.startDate)} al ${formatDate(m.endDate)}`,
    m.status.toUpperCase(),
  ]);

  autoTable(doc, {
    startY: 46,
    head: [['#', 'Nombre Completo', 'Cédula / DNI', 'Teléfono', 'Tipo Plan', 'Vigencia / Créditos', 'Estado']],
    body: tableRows,
    theme: 'striped',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [30, 41, 59],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { fontStyle: 'bold' },
      2: { fontStyle: 'bold' },
      6: { fontStyle: 'bold' },
    },
  });

  addPdfFooter(doc);
  doc.save(`Socios_Gimnasio_${new Date().toISOString().split('T')[0]}.pdf`);
}

/**
 * 2. Exportar Finanzas y Balance de Caja en PDF
 */
export function exportFinancesPdf(transactions: Transaction[]) {
  const doc = new jsPDF('portrait');
  const ingresos = transactions.filter(t => t.type === 'ingreso').reduce((acc, t) => acc + t.amount, 0);
  const gastos = transactions.filter(t => t.type === 'gasto').reduce((acc, t) => acc + t.amount, 0);
  const balance = ingresos - gastos;

  addPdfHeader(
    doc,
    'ESTADO DE FINANZAS & MOVIMIENTOS DE CAJA',
    `Ingresos: ${formatCurrency(ingresos)} | Gastos: ${formatCurrency(gastos)} | Balance Neto: ${formatCurrency(balance)}`
  );

  const tableRows = transactions.map((t, idx) => [
    idx + 1,
    formatDateTime(t.date).split(' ')[0],
    t.receiptNumber,
    t.category,
    t.description,
    t.paymentMethod,
    t.type === 'ingreso' ? `+${formatCurrency(t.amount)}` : `-${formatCurrency(t.amount)}`,
  ]);

  autoTable(doc, {
    startY: 46,
    head: [['#', 'Fecha', 'Recibo', 'Categoría', 'Concepto', 'Método', 'Monto']],
    body: tableRows,
    theme: 'striped',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [30, 41, 59],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      6: { halign: 'right', fontStyle: 'bold' },
    },
  });

  addPdfFooter(doc);
  doc.save(`Finanzas_Caja_${new Date().toISOString().split('T')[0]}.pdf`);
}

/**
 * 3. Exportar Historial de Accesos / Check-ins en PDF
 */
export function exportCheckInsPdf(checkIns: CheckInRecord[]) {
  const doc = new jsPDF('portrait');
  const permitidos = checkIns.filter(c => c.status === 'permitido').length;
  const denegados = checkIns.filter(c => c.status === 'denegado').length;

  addPdfHeader(
    doc,
    'HISTORIAL DE ACCESOS Y TORNITIQUETE',
    `Total accesos: ${checkIns.length} | Permitidos: ${permitidos} | Denegados: ${denegados}`
  );

  const tableRows = checkIns.map((c, idx) => [
    idx + 1,
    formatDateTime(c.timestamp),
    c.memberName,
    c.documentId,
    c.planType.toUpperCase(),
    c.status.toUpperCase(),
    c.reason || 'Acceso regular',
  ]);

  autoTable(doc, {
    startY: 46,
    head: [['#', 'Fecha / Hora', 'Socio', 'Documento', 'Plan', 'Resultado', 'Detalle']],
    body: tableRows,
    theme: 'striped',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [30, 41, 59],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      5: { fontStyle: 'bold' },
    },
  });

  addPdfFooter(doc);
  doc.save(`Asistencias_CheckIn_${new Date().toISOString().split('T')[0]}.pdf`);
}

/**
 * 4. Exportar Inventario & Mantenimiento de Máquinas en PDF
 */
export function exportEquipmentPdf(equipment: GymEquipment[]) {
  const doc = new jsPDF('portrait');
  const operativos = equipment.filter(e => e.status === 'Operativo').length;
  const enMantenimiento = equipment.filter(e => e.status === 'En mantenimiento').length;

  addPdfHeader(
    doc,
    'INVENTARIO DE EQUIPOS & MANTENIMIENTO TÉCNICO',
    `Total flota: ${equipment.length} equipos | Operativos: ${operativos} | En mantenimiento: ${enMantenimiento}`
  );

  const tableRows = equipment.map((e, idx) => [
    idx + 1,
    e.name,
    e.category,
    e.serialNumber,
    e.status,
    formatDate(e.lastMaintenanceDate),
    formatDate(e.nextMaintenanceDate),
    e.notes || 'Sin observaciones',
  ]);

  autoTable(doc, {
    startY: 46,
    head: [['#', 'Equipo / Máquina', 'Categoría', 'Código / Serial', 'Estado', 'Últ. Revisión', 'Próx. Revisión', 'Observaciones']],
    body: tableRows,
    theme: 'striped',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [30, 41, 59],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { fontStyle: 'bold' },
      4: { fontStyle: 'bold' },
    },
  });

  addPdfFooter(doc);
  doc.save(`Equipos_Mantenimiento_${new Date().toISOString().split('T')[0]}.pdf`);
}

/**
 * 5. Reporte Ejecutivo Integral del Gimnasio
 */
export function exportCompleteGymReportPdf({
  members,
  transactions,
  checkIns,
  equipment,
}: {
  members: Member[];
  transactions: Transaction[];
  checkIns: CheckInRecord[];
  equipment: GymEquipment[];
}) {
  const doc = new jsPDF('portrait');
  addPdfHeader(
    doc,
    'INFORME EJECUTIVO INTEGRAL DEL GIMNASIO',
    'Consolidado general de operaciones, membresías, finanzas e infraestructura'
  );

  // Cuadros resumen de métricas clave (KPIs)
  const ingresos = transactions.filter(t => t.type === 'ingreso').reduce((acc, t) => acc + t.amount, 0);
  const gastos = transactions.filter(t => t.type === 'gasto').reduce((acc, t) => acc + t.amount, 0);
  const balance = ingresos - gastos;

  const kpis = [
    ['Total Socios Registrados', `${members.length} socios`],
    ['Socios Activos Vigentes', `${members.filter(m => m.status === 'activo').length} socios`],
    ['Socios Por Vencer / Vencidos', `${members.filter(m => m.status !== 'activo').length} socios`],
    ['Total Accesos Registrados', `${checkIns.length} ingresos`],
    ['Ingresos Totales en Caja', formatCurrency(ingresos)],
    ['Gastos Operativos', formatCurrency(gastos)],
    ['Balance Neto Disponible', formatCurrency(balance)],
    ['Máquinas Operativas (100%)', `${equipment.filter(e => e.status === 'Operativo').length} de ${equipment.length}`],
  ];

  autoTable(doc, {
    startY: 46,
    head: [['Indicador Operativo Clave', 'Valor Actual']],
    body: kpis,
    theme: 'grid',
    headStyles: {
      fillColor: [16, 185, 129],
      textColor: [255, 255, 255],
      fontSize: 9,
      fontStyle: 'bold',
    },
    styles: {
      fontSize: 9,
      cellPadding: 3,
    },
    columnStyles: {
      0: { fontStyle: 'bold' },
      1: { halign: 'right', fontStyle: 'bold' },
    },
  });

  // Tabla rápida de últimas transacciones
  const lastTrx = transactions.slice(0, 10).map((t, i) => [
    i + 1,
    formatDate(t.date),
    t.receiptNumber,
    t.category,
    t.type === 'ingreso' ? `+${formatCurrency(t.amount)}` : `-${formatCurrency(t.amount)}`,
  ]);

  autoTable(doc, {
    startY: (doc as any).lastAutoTable.finalY + 10,
    head: [['#', 'Fecha', 'Recibo', 'Categoría', 'Monto']],
    body: lastTrx,
    theme: 'striped',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontSize: 8,
    },
    styles: { fontSize: 8, cellPadding: 2 },
  });

  addPdfFooter(doc);
  doc.save(`Informe_Ejecutivo_Gym_${new Date().toISOString().split('T')[0]}.pdf`);
}
