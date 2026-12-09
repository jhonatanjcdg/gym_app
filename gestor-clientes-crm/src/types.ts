export type LicensePlanModel =
  | 'suscripcion_mensual'
  | 'suscripcion_anual'
  | 'pago_unico'
  | 'demo_prueba';

export type ClientStatus =
  | 'activo'
  | 'por_vencer'
  | 'vencido_mora'
  | 'demo'
  | 'suspendido';

export type CrmPaymentMethod =
  | 'Nequi'
  | 'Daviplata'
  | 'Bancolombia / Transferencia'
  | 'Efectivo'
  | 'Tarjeta / Link';

export interface SoftwareClient {
  id: string;
  gymName: string; // Nombre del Gimnasio cliente
  nit: string; // NIT o Cédula del dueño
  ownerName: string; // Nombre del dueño o administrador
  phone: string; // WhatsApp para cobros y soporte
  email: string;
  city: string;
  address: string;
  planModel: LicensePlanModel;
  status: ClientStatus;
  agreedPrice: number; // Precio de su mensualidad, anualidad o licencia única
  totalPaid: number; // Total histórico que te ha pagado
  pendingBalance: number; // Saldo pendiente que te debe (cuotas o mes atrasado)
  pendingBalanceNote?: string; // Ej: "Pagó 50% al instalar, paga el resto el 10 de Dic"
  installDate: string; // YYYY-MM-DD
  nextBillingDate: string; // YYYY-MM-DD (Fecha del próximo cobro de suscripción o soporte)
  licenseKey: string; // Serial único ej: TPG-2026-8F4A-992C
  installedVersion: string; // Ej: "v1.0.0"
  authorizedPcs: number; // Ej: 1 o 2 computadores
  anydeskId?: string; // Código AnyDesk / TeamViewer para soporte remoto
  includesCloud: boolean; // Si incluye sincronización Supabase
  notes?: string;
}

export interface ClientPayment {
  id: string;
  receiptNumber: string;
  clientId: string;
  gymName: string;
  date: string; // ISO
  amount: number;
  concept:
    | 'Suscripción Mensual'
    | 'Suscripción Anual'
    | 'Licencia Pago Único'
    | 'Abono / Cuota Pendiente'
    | 'Soporte / Actualización';
  paymentMethod: CrmPaymentMethod;
  notes?: string;
}

export interface SupportTicket {
  id: string;
  clientId: string;
  gymName: string;
  createdAt: string; // YYYY-MM-DD
  type:
    | 'Instalación Inicial'
    | 'Actualización .exe'
    | 'Soporte AnyDesk'
    | 'Mejora / Personalización'
    | 'Capacitación';
  priority: 'Alta' | 'Media' | 'Baja';
  status: 'Pendiente' | 'En Proceso' | 'Resuelto';
  description: string;
  anydeskId?: string;
}

export interface ProspectLead {
  id: string;
  gymName: string;
  contactName: string;
  phone: string;
  city: string;
  interestedPlan: LicensePlanModel;
  quotedAmount: number;
  stage:
    | 'Por Contactar'
    | 'Demo Mostrada'
    | 'Cotización Enviada'
    | 'En Negociación'
    | 'Ganado';
  nextFollowUpDate: string; // YYYY-MM-DD
  notes?: string;
}

export interface VendorProfileConfig {
  vendorName: string; // Tu nombre o nombre de tu empresa de software
  vendorNitOrId: string; // Tu Cédula o NIT para las cuentas de cobro PDF
  vendorPhone: string; // Tu WhatsApp de soporte/ventas
  paymentAccountsText: string; // Ej: "Nequi / Daviplata: 300 123 4567 | Ahorros Bancolombia: 123-456789-00"
  defaultMonthlyPrice: number; // Ej: 85000
  defaultAnnualPrice: number; // Ej: 850000
  defaultSinglePaymentPrice: number; // Ej: 850000
  currentSoftwareVersion: string; // Ej: "v1.0.0"
}
