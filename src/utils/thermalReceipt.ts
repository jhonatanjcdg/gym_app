import { Member, Transaction, CartItem, CashCloseRecord, GymProfileConfig } from '../types';
import { formatCurrency, formatDateTime, formatDate } from './formatters';

function printHtmlContent(content: string) {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) return;

  const fullHtml = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>Ticket Comprobante</title>
        <style>
          @page {
            size: 80mm auto;
            margin: 4mm;
          }
          body {
            font-family: 'Courier New', Courier, monospace;
            font-size: 11px;
            line-height: 1.35;
            color: #000;
            background: #fff;
            width: 72mm;
            margin: 0 auto;
            padding: 2mm 0;
          }
          .text-center { text-align: center; }
          .text-right { text-align: right; }
          .font-bold { font-weight: bold; }
          .title { font-size: 15px; font-weight: bold; text-transform: uppercase; margin-bottom: 2px; }
          .subtitle { font-size: 10px; margin-bottom: 3px; }
          .divider { border-top: 1px dashed #000; margin: 6px 0; }
          .row { display: flex; justify-content: space-between; }
          .footer { font-size: 9px; text-align: center; margin-top: 8px; }
        </style>
      </head>
      <body>
        ${content}
      </body>
    </html>
  `;

  doc.open();
  doc.write(fullHtml);
  doc.close();

  iframe.contentWindow?.focus();
  setTimeout(() => {
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (document.body.contains(iframe)) {
        document.body.removeChild(iframe);
      }
    }, 1500);
  }, 250);
}

/**
 * Imprimir ticket de pago de membresía o pase diario
 */
export function printMembershipTicket({
  member,
  transaction,
  gymConfig,
}: {
  member: Member;
  transaction: Transaction;
  gymConfig: GymProfileConfig;
}) {
  const content = `
    <div class="text-center">
      <div class="title">${gymConfig.name || 'TITAN PULSE GYM'}</div>
      <div class="subtitle">NIT / C.C: ${gymConfig.nit || '901.458.789-1'}</div>
      <div class="subtitle">${gymConfig.address || 'Sede Principal • Calle 50 # 45-20'}</div>
      <div class="subtitle">Tel: ${gymConfig.phone || '+57 300 123 4567'}</div>
    </div>

    <div class="divider"></div>

    <div class="text-center font-bold">COMPROBANTE DE PAGO</div>
    <div class="row"><span>Recibo:</span><span class="font-bold">${transaction.receiptNumber}</span></div>
    <div class="row"><span>Fecha:</span><span>${formatDateTime(transaction.date)}</span></div>
    <div class="row"><span>Método:</span><span>${transaction.paymentMethod}</span></div>

    <div class="divider"></div>

    <div><strong>Socio:</strong> ${member.name}</div>
    <div><strong>Cédula / ID:</strong> ${member.documentId}</div>
    <div><strong>Teléfono:</strong> ${member.phone}</div>

    <div class="divider"></div>

    <div class="row font-bold">
      <span>Concepto</span>
      <span>Total</span>
    </div>
    <div class="row">
      <span>Plan ${member.planType.toUpperCase()}</span>
      <span class="font-bold">${formatCurrency(transaction.amount)}</span>
    </div>

    ${
      member.planType === 'tiquetera'
        ? `<div class="row"><span>Créditos:</span><span>${member.totalCredits || 12} Entradas</span></div>`
        : `<div class="row"><span>Vigencia:</span><span>${formatDate(member.startDate)} al ${formatDate(member.endDate)}</span></div>`
    }

    <div class="divider"></div>

    <div class="row font-bold" style="font-size: 13px;">
      <span>TOTAL PAGADO:</span>
      <span>${formatCurrency(transaction.amount)}</span>
    </div>

    <div class="divider"></div>

    <div class="footer">
      <div>${gymConfig.receiptFooterText || '¡Gracias por entrenar con nosotros!'}</div>
      <div style="margin-top: 3px;">Conserve este ticket como constancia de pago.</div>
      <div>Software: Titan Pulse OS</div>
    </div>
  `;

  printHtmlContent(content);
}

/**
 * Imprimir ticket de venta rápida de tienda / cafetería POS
 */
export function printPosSaleTicket({
  items,
  total,
  paymentMethod,
  receiptNumber,
  customerName,
  gymConfig,
}: {
  items: CartItem[];
  total: number;
  paymentMethod: string;
  receiptNumber: string;
  customerName?: string;
  gymConfig: GymProfileConfig;
}) {
  const itemsHtml = items
    .map(
      item => `
      <div class="row">
        <span>${item.quantity}x ${item.product.name}</span>
        <span>${formatCurrency(item.product.price * item.quantity)}</span>
      </div>
    `
    )
    .join('');

  const content = `
    <div class="text-center">
      <div class="title">${gymConfig.name || 'TITAN PULSE GYM'}</div>
      <div class="subtitle">TIENDA & MINI-POS</div>
      <div class="subtitle">NIT: ${gymConfig.nit || '901.458.789-1'}</div>
      <div class="subtitle">${gymConfig.address || 'Sede Principal'}</div>
    </div>

    <div class="divider"></div>

    <div class="row"><span>Ticket:</span><span class="font-bold">${receiptNumber}</span></div>
    <div class="row"><span>Fecha:</span><span>${formatDateTime(new Date().toISOString())}</span></div>
    <div class="row"><span>Cliente:</span><span>${customerName || 'Cliente de Mostrador'}</span></div>
    <div class="row"><span>Pago:</span><span>${paymentMethod}</span></div>

    <div class="divider"></div>

    <div class="row font-bold">
      <span>Cant / Producto</span>
      <span>Subtotal</span>
    </div>

    ${itemsHtml}

    <div class="divider"></div>

    <div class="row font-bold" style="font-size: 13px;">
      <span>TOTAL A PAGAR:</span>
      <span>${formatCurrency(total)}</span>
    </div>

    <div class="divider"></div>

    <div class="footer">
      <div>${gymConfig.receiptFooterText || '¡Gracias por su compra!'}</div>
      <div>Titan Pulse POS</div>
    </div>
  `;

  printHtmlContent(content);
}

/**
 * Imprimir ticket oficial de Cierre y Arqueo de Caja
 */
export function printCashCloseTicket({
  record,
  gymConfig,
}: {
  record: CashCloseRecord;
  gymConfig: GymProfileConfig;
}) {
  const isBalanced = record.difference === 0;
  const isSurplus = record.difference > 0;

  const content = `
    <div class="text-center">
      <div class="title">${gymConfig.name || 'TITAN PULSE GYM'}</div>
      <div class="subtitle">CIERRE & ARQUEO DE CAJA</div>
      <div class="subtitle">Fecha: ${formatDateTime(record.date)}</div>
    </div>

    <div class="divider"></div>

    <div class="row font-bold">
      <span>RESUMEN DE CAJA</span>
    </div>
    <div class="row">
      <span>Base Inicial de Caja:</span>
      <span>${formatCurrency(record.initialBase)}</span>
    </div>
    <div class="row">
      <span>(+) Ventas Efectivo:</span>
      <span>${formatCurrency(record.incomeCash)}</span>
    </div>
    <div class="row">
      <span>(+) Nequi / Transf:</span>
      <span>${formatCurrency(record.incomeTransf)}</span>
    </div>
    <div class="row">
      <span>(+) Tarjeta / Datáfono:</span>
      <span>${formatCurrency(record.incomeCard)}</span>
    </div>
    <div class="row">
      <span>(-) Gastos del Turno:</span>
      <span>-${formatCurrency(record.totalExpenses)}</span>
    </div>

    <div class="divider"></div>

    <div class="row font-bold">
      <span>Efectivo Esperado en Cajón:</span>
      <span>${formatCurrency(record.expectedCashInDrawer)}</span>
    </div>
    <div class="row font-bold">
      <span>Efectivo Físico Contado:</span>
      <span>${formatCurrency(record.countedCashInDrawer)}</span>
    </div>

    <div class="row font-bold" style="margin-top: 3px;">
      <span>DIFERENCIA:</span>
      <span>${isBalanced ? '$0 (CUADRADO)' : (isSurplus ? `+${formatCurrency(record.difference)} (SOBRANTE)` : `-${formatCurrency(Math.abs(record.difference))} (FALTANTE)`)}</span>
    </div>

    ${record.notes ? `<div class="divider"></div><div><strong>Notas:</strong> ${record.notes}</div>` : ''}

    <div class="divider"></div>

    <br><br>
    <div class="text-center">
      _____________________________
      <div style="font-size: 9px; margin-top: 3px;">Firma de Recepción / Cajero</div>
    </div>

    <div class="footer">
      <div>Auditoría Oficial • Titan Pulse OS</div>
    </div>
  `;

  printHtmlContent(content);
}

/**
 * Reimprimir cualquier comprobante de ingreso o gasto desde el Libro Mayor de Finanzas
 */
export function printTransactionReceipt({
  transaction,
  gymConfig,
}: {
  transaction: Transaction;
  gymConfig: GymProfileConfig;
}) {
  const isIncome = transaction.type === 'ingreso';
  const content = `
    <div class="text-center">
      <div class="title">${gymConfig.name || 'TITAN PULSE GYM'}</div>
      <div class="subtitle">NIT / C.C: ${gymConfig.nit || '901.458.789-1'}</div>
      <div class="subtitle">${gymConfig.address || 'Sede Principal'}</div>
      <div class="subtitle">Tel: ${gymConfig.phone || '+57 300 123 4567'}</div>
    </div>

    <div class="divider"></div>

    <div class="text-center font-bold">${isIncome ? 'COMPROBANTE DE INGRESO' : 'COMPROBANTE DE EGRESO / GASTO'}</div>
    <div class="row"><span>Comprobante:</span><span class="font-bold">${transaction.receiptNumber}</span></div>
    <div class="row"><span>Fecha:</span><span>${formatDateTime(transaction.date)}</span></div>
    <div class="row"><span>Categoría:</span><span>${transaction.category}</span></div>
    <div class="row"><span>Medio Pago:</span><span>${transaction.paymentMethod}</span></div>
    ${transaction.memberName ? `<div class="row"><span>Cliente/Socio:</span><span>${transaction.memberName}</span></div>` : ''}

    <div class="divider"></div>

    <div><strong>Detalle:</strong></div>
    <div>${transaction.description}</div>

    <div class="divider"></div>

    <div class="row font-bold" style="font-size: 13px;">
      <span>MONTO TOTAL:</span>
      <span>${formatCurrency(transaction.amount)}</span>
    </div>

    <div class="divider"></div>

    <div class="footer">
      <div>${gymConfig.receiptFooterText || '¡Gracias por su preferencia!'}</div>
      <div>Copia de Comprobante • Titan Pulse OS</div>
    </div>
  `;

  printHtmlContent(content);
}
