import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import confetti from 'canvas-confetti';
import {
  LayoutDashboard,
  Building2,
  KeyRound,
  DollarSign,
  Wrench,
  Target,
  Settings,
  Plus,
  Search,
  MessageCircle,
  FileText,
  Download,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Trash2,
  Edit3,
  Copy,
  Sparkles,
  HandCoins,
  RefreshCw,
  Monitor,
  ShieldCheck,
  TrendingUp,
  Users,
  X,
  ArrowUpRight,
} from 'lucide-react';
import {
  SoftwareClient,
  ClientPayment,
  SupportTicket,
  ProspectLead,
  VendorProfileConfig,
  LicensePlanModel,
  ClientStatus,
  CrmPaymentMethod,
} from './types';
import {
  formatCOP,
  getPlanModelLabel,
  generateClientLicenseAndInvoicePdf,
  generateVendorFinancialReportPdf,
} from './utils/pdfGenerator';

const STORAGE_PREFIX = 'titan_vendor_crm_';

function generateLicenseSerial(gymName = 'TITAN'): string {
  const cleanPrefix = gymName
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
    .slice(0, 3)
    .padEnd(3, 'X');
  const seg1 = Math.random().toString(36).substring(2, 6).toUpperCase();
  const seg2 = Math.random().toString(36).substring(2, 6).toUpperCase();
  const year = new Date().getFullYear();
  return `TPG-${year}-${cleanPrefix}-${seg1}-${seg2}`;
}

function getDaysUntil(dateStr: string): number {
  if (!dateStr) return 999;
  const target = new Date(dateStr + 'T23:59:59');
  const now = new Date();
  const diff = target.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

const DEFAULT_VENDOR: VendorProfileConfig = {
  vendorName: 'Titan Pulse Software',
  vendorNitOrId: '1.000.000.000',
  vendorPhone: '+57 300 000 0000',
  paymentAccountsText: 'Nequi / Daviplata: 300 000 0000  |  Bancolombia Ahorros: 000-000000-00',
  defaultMonthlyPrice: 85000,
  defaultAnnualPrice: 850000,
  defaultSinglePaymentPrice: 850000,
  currentSoftwareVersion: 'v1.0.0',
};

const todayIso = new Date().toISOString().split('T')[0];
const in3Days = (() => {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  return d.toISOString().split('T')[0];
})();
const in25Days = (() => {
  const d = new Date();
  d.setDate(d.getDate() + 25);
  return d.toISOString().split('T')[0];
})();
const ago4Days = (() => {
  const d = new Date();
  d.setDate(d.getDate() - 4);
  return d.toISOString().split('T')[0];
})();

const SEED_CLIENTS: SoftwareClient[] = [
  {
    id: 'CLI-001',
    gymName: 'Gimnasio Iron Fitness Club',
    nit: '901.442.118-2',
    ownerName: 'Andrés Felipe Restrepo',
    phone: '+57 310 456 7890',
    email: 'admin@ironfitness.co',
    city: 'Medellín',
    address: 'Calle 33 # 74-20',
    planModel: 'pago_unico',
    status: 'activo',
    agreedPrice: 850000,
    totalPaid: 450000,
    pendingBalance: 400000,
    pendingBalanceNote: 'Pagó $450.000 al instalar; paga los $400.000 restantes en 15 días',
    installDate: todayIso,
    nextBillingDate: '2027-11-24',
    licenseKey: 'TPG-2026-IRO-8F4K-92MA',
    installedVersion: 'v1.0.0',
    authorizedPcs: 1,
    anydeskId: '1 458 920 311',
    includesCloud: false,
    notes: 'Primer cliente instalado con impresora térmica de 80mm en recepción.',
  },
  {
    id: 'CLI-002',
    gymName: 'Olympus Training Center',
    nit: '1037654321',
    ownerName: 'Valentina Gómez',
    phone: '+57 314 789 1234',
    email: 'olympus.gym@gmail.com',
    city: 'Bogotá',
    address: 'Carrera 15 # 104-30',
    planModel: 'suscripcion_mensual',
    status: 'por_vencer',
    agreedPrice: 85000,
    totalPaid: 255000,
    pendingBalance: 0,
    installDate: '2026-08-27',
    nextBillingDate: in3Days,
    licenseKey: 'TPG-2026-OLY-3C9P-71XZ',
    installedVersion: 'v1.0.0',
    authorizedPcs: 1,
    anydeskId: '982 341 552',
    includesCloud: true,
    notes: 'Paga puntualmente por Nequi cada fin de mes.',
  },
  {
    id: 'CLI-003',
    gymName: 'Spartan Box & Gym',
    nit: '900.812.334-9',
    ownerName: 'Jorge Luis Pardo',
    phone: '+57 320 555 8899',
    email: 'spartanbox@hotmail.com',
    city: 'Cali',
    address: 'Av. Roosevelt # 39-15',
    planModel: 'suscripcion_mensual',
    status: 'vencido_mora',
    agreedPrice: 90000,
    totalPaid: 180000,
    pendingBalance: 90000,
    pendingBalanceNote: 'Mes vencido hace 4 días - Prometió transferencia hoy',
    installDate: '2026-09-20',
    nextBillingDate: ago4Days,
    licenseKey: 'TPG-2026-SPA-5M2Q-19LK',
    installedVersion: 'v1.0.0',
    authorizedPcs: 2,
    anydeskId: '741 852 963',
    includesCloud: true,
    notes: 'Usa 2 computadores (recepción y oficina).',
  },
];

const SEED_PAYMENTS: ClientPayment[] = [
  {
    id: 'PAY-1001',
    receiptNumber: 'FAC-1001',
    clientId: 'CLI-001',
    gymName: 'Gimnasio Iron Fitness Club',
    date: new Date().toISOString(),
    amount: 450000,
    concept: 'Licencia Pago Único',
    paymentMethod: 'Bancolombia / Transferencia',
    notes: 'Abono inicial 50% por instalación de licencia perpetua',
  },
  {
    id: 'PAY-1002',
    receiptNumber: 'FAC-1002',
    clientId: 'CLI-002',
    gymName: 'Olympus Training Center',
    date: new Date(Date.now() - 86400000 * 25).toISOString(),
    amount: 85000,
    concept: 'Suscripción Mensual',
    paymentMethod: 'Nequi',
    notes: 'Pago mensualidad software + nube',
  },
];

const SEED_TICKETS: SupportTicket[] = [
  {
    id: 'TCK-01',
    clientId: 'CLI-001',
    gymName: 'Gimnasio Iron Fitness Club',
    createdAt: todayIso,
    type: 'Instalación Inicial',
    priority: 'Alta',
    status: 'Resuelto',
    description: 'Instalación de Setup.exe v1.0.0, configuración de nombre del gimnasio y prueba de ticket 80mm.',
    anydeskId: '1 458 920 311',
  },
  {
    id: 'TCK-02',
    clientId: 'CLI-002',
    gymName: 'Olympus Training Center',
    createdAt: todayIso,
    type: 'Capacitación',
    priority: 'Media',
    status: 'Pendiente',
    description: 'Explicar a la nueva recepcionista cómo usar el botón "Dejar Pasar (Paga Después)" y el Cierre de Turno.',
    anydeskId: '982 341 552',
  },
];

const SEED_PROSPECTS: ProspectLead[] = [
  {
    id: 'PRO-01',
    gymName: 'Gimnasio Titanes del Norte',
    contactName: 'Carlos Mario Vélez',
    phone: '+57 311 222 3344',
    city: 'Medellín',
    interestedPlan: 'pago_unico',
    quotedAmount: 850000,
    stage: 'Demo Mostrada',
    nextFollowUpDate: todayIso,
    notes: 'Le encantó que no necesita internet y que tiene control de fiados ("Paga Después"). Llamar hoy para instalar mañana.',
  },
  {
    id: 'PRO-02',
    gymName: 'Fitness Studio La 80',
    contactName: 'Diana Marcela Soto',
    phone: '+57 315 666 7788',
    city: 'Bogotá',
    interestedPlan: 'suscripcion_mensual',
    quotedAmount: 85000,
    stage: 'Cotización Enviada',
    nextFollowUpDate: in3Days,
    notes: 'Prefiere pagar $85.000 mensuales. Quiere empezar el día 1 del mes.',
  },
];

type NavSection =
  | 'dashboard'
  | 'clients'
  | 'licenses'
  | 'payments'
  | 'support'
  | 'prospects'
  | 'settings';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavSection>('dashboard');
  const [toastMsg, setToastMsg] = useState<{ title: string; text: string } | null>(null);

  // Persistent States
  const [vendor, setVendor] = useState<VendorProfileConfig>(() => {
    const saved = localStorage.getItem(`${STORAGE_PREFIX}vendor`);
    return saved ? JSON.parse(saved) : DEFAULT_VENDOR;
  });

  const [clients, setClients] = useState<SoftwareClient[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_PREFIX}clients`);
    return saved ? JSON.parse(saved) : SEED_CLIENTS;
  });

  const [payments, setPayments] = useState<ClientPayment[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_PREFIX}payments`);
    return saved ? JSON.parse(saved) : SEED_PAYMENTS;
  });

  const [tickets, setTickets] = useState<SupportTicket[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_PREFIX}tickets`);
    return saved ? JSON.parse(saved) : SEED_TICKETS;
  });

  const [prospects, setProspects] = useState<ProspectLead[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_PREFIX}prospects`);
    return saved ? JSON.parse(saved) : SEED_PROSPECTS;
  });

  // Search & Filter states
  const [clientSearch, setClientSearch] = useState('');
  const [clientFilter, setClientFilter] = useState<'all' | LicensePlanModel | 'deuda' | 'por_cobrar'>('all');

  // Modals
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<SoftwareClient | null>(null);
  const [paymentModalClient, setPaymentModalClient] = useState<SoftwareClient | null>(null);
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [isProspectModalOpen, setIsProspectModalOpen] = useState(false);

  // Client Form State
  const [fGymName, setFGymName] = useState('');
  const [fNit, setFNit] = useState('');
  const [fOwner, setFOwner] = useState('');
  const [fPhone, setFPhone] = useState('');
  const [fEmail, setFEmail] = useState('');
  const [fCity, setFCity] = useState('Medellín');
  const [fAddress, setFAddress] = useState('');
  const [fPlanModel, setFPlanModel] = useState<LicensePlanModel>('pago_unico');
  const [fAgreedPrice, setFAgreedPrice] = useState<number>(850000);
  const [fInitialPaid, setFInitialPaid] = useState<number>(850000);
  const [fPendingNote, setFPendingNote] = useState('');
  const [fNextBilling, setFNextBilling] = useState(in25Days);
  const [fAnydesk, setFAnydesk] = useState('');
  const [fPcs, setFPcs] = useState<number>(1);
  const [fCloud, setFCloud] = useState<boolean>(false);
  const [fNotes, setFNotes] = useState('');

  // Payment Modal Form State
  const [pAmount, setPAmount] = useState<number>(85000);
  const [pConcept, setPConcept] = useState<ClientPayment['concept']>('Suscripción Mensual');
  const [pMethod, setPMethod] = useState<CrmPaymentMethod>('Nequi');
  const [pExtendDays, setPExtendDays] = useState<number>(30);
  const [pNotes, setPNotes] = useState<string>('');

  // Ticket Form State
  const [tClientId, setTClientId] = useState<string>('');
  const [tType, setTType] = useState<SupportTicket['type']>('Soporte AnyDesk');
  const [tPriority, setTPriority] = useState<SupportTicket['priority']>('Media');
  const [tDesc, setTDesc] = useState<string>('');

  // Prospect Form State
  const [prGymName, setPrGymName] = useState('');
  const [prContact, setPrContact] = useState('');
  const [prPhone, setPrPhone] = useState('');
  const [prCity, setPrCity] = useState('');
  const [prPlan, setPrPlan] = useState<LicensePlanModel>('pago_unico');
  const [prQuote, setPrQuote] = useState<number>(850000);
  const [prStage, setPrStage] = useState<ProspectLead['stage']>('Demo Mostrada');
  const [prNotes, setPrNotes] = useState('');

  // Quick License Generator State
  const [genGymName, setGenGymName] = useState('');
  const [generatedKey, setGeneratedKey] = useState('TPG-2026-PRO-9X4F-22KM');

  const notify = (title: string, text: string) => {
    setToastMsg({ title, text });
    setTimeout(() => setToastMsg(null), 4000);
  };

  // Sync to localStorage & Electron Auto-Backup
  useEffect(() => {
    localStorage.setItem(`${STORAGE_PREFIX}vendor`, JSON.stringify(vendor));
    localStorage.setItem(`${STORAGE_PREFIX}clients`, JSON.stringify(clients));
    localStorage.setItem(`${STORAGE_PREFIX}payments`, JSON.stringify(payments));
    localStorage.setItem(`${STORAGE_PREFIX}tickets`, JSON.stringify(tickets));
    localStorage.setItem(`${STORAGE_PREFIX}prospects`, JSON.stringify(prospects));

    const win = window as unknown as {
      electronAPI?: {
        saveAutoBackup: (json: string) => Promise<void>;
        onRequestBackup: (cb: () => void) => void;
      };
    };
    if (win.electronAPI) {
      const backupPayload = JSON.stringify(
        { vendor, clients, payments, tickets, prospects, exportedAt: new Date().toISOString() },
        null,
        2
      );
      win.electronAPI.onRequestBackup(() => {
        win.electronAPI?.saveAutoBackup(backupPayload);
      });
      win.electronAPI.saveAutoBackup(backupPayload);
    }
  }, [vendor, clients, payments, tickets, prospects]);

  // Recalculate client status based on nextBillingDate & pendingBalance
  const getComputedStatus = (c: SoftwareClient): ClientStatus => {
    if (c.status === 'suspendido') return 'suspendido';
    if (c.planModel === 'demo_prueba') return 'demo';
    if (c.planModel === 'pago_unico') {
      return c.pendingBalance > 0 ? 'por_vencer' : 'activo';
    }
    const days = getDaysUntil(c.nextBillingDate);
    if (days < 0) return 'vencido_mora';
    if (days <= 5) return 'por_vencer';
    return 'activo';
  };

  // KPIs
  const mrr = clients
    .filter(c => c.status !== 'suspendido')
    .reduce((sum, c) => {
      if (c.planModel === 'suscripcion_mensual') return sum + c.agreedPrice;
      if (c.planModel === 'suscripcion_anual') return sum + Math.round(c.agreedPrice / 12);
      return sum;
    }, 0);

  const totalCollected = payments.reduce((sum, p) => sum + p.amount, 0);
  const totalReceivable = clients.reduce((sum, c) => sum + (c.pendingBalance || 0), 0);
  const clientsNeedingAttention = clients.filter(c => {
    const st = getComputedStatus(c);
    return st === 'vencido_mora' || st === 'por_vencer' || c.pendingBalance > 0;
  });

  // Open Modal to Create or Edit Client
  const openCreateClient = () => {
    setEditingClient(null);
    setFGymName('');
    setFNit('');
    setFOwner('');
    setFPhone('+57 ');
    setFEmail('');
    setFCity('Medellín');
    setFAddress('');
    setFPlanModel('pago_unico');
    setFAgreedPrice(vendor.defaultSinglePaymentPrice);
    setFInitialPaid(vendor.defaultSinglePaymentPrice);
    setFPendingNote('');
    setFNextBilling(in25Days);
    setFAnydesk('');
    setFPcs(1);
    setFCloud(false);
    setFNotes('');
    setIsClientModalOpen(true);
  };

  const openEditClient = (c: SoftwareClient) => {
    setEditingClient(c);
    setFGymName(c.gymName);
    setFNit(c.nit);
    setFOwner(c.ownerName);
    setFPhone(c.phone);
    setFEmail(c.email);
    setFCity(c.city);
    setFAddress(c.address);
    setFPlanModel(c.planModel);
    setFAgreedPrice(c.agreedPrice);
    setFInitialPaid(c.totalPaid);
    setFPendingNote(c.pendingBalanceNote || '');
    setFNextBilling(c.nextBillingDate);
    setFAnydesk(c.anydeskId || '');
    setFPcs(c.authorizedPcs);
    setFCloud(c.includesCloud);
    setFNotes(c.notes || '');
    setIsClientModalOpen(true);
  };

  const handlePlanChangeInForm = (model: LicensePlanModel) => {
    setFPlanModel(model);
    if (model === 'suscripcion_mensual') {
      setFAgreedPrice(vendor.defaultMonthlyPrice);
      setFInitialPaid(vendor.defaultMonthlyPrice);
      const d = new Date();
      d.setDate(d.getDate() + 30);
      setFNextBilling(d.toISOString().split('T')[0]);
    } else if (model === 'suscripcion_anual') {
      setFAgreedPrice(vendor.defaultAnnualPrice);
      setFInitialPaid(vendor.defaultAnnualPrice);
      const d = new Date();
      d.setDate(d.getDate() + 365);
      setFNextBilling(d.toISOString().split('T')[0]);
    } else if (model === 'pago_unico') {
      setFAgreedPrice(vendor.defaultSinglePaymentPrice);
      setFInitialPaid(vendor.defaultSinglePaymentPrice);
      const d = new Date();
      d.setDate(d.getDate() + 365);
      setFNextBilling(d.toISOString().split('T')[0]);
    } else {
      setFAgreedPrice(0);
      setFInitialPaid(0);
      const d = new Date();
      d.setDate(d.getDate() + 7);
      setFNextBilling(d.toISOString().split('T')[0]);
    }
  };

  const handleSaveClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fGymName.trim()) return;

    const calculatedPending = Math.max(0, fAgreedPrice - fInitialPaid);

    if (editingClient) {
      const updated: SoftwareClient = {
        ...editingClient,
        gymName: fGymName.trim(),
        nit: fNit.trim() || 'N/A',
        ownerName: fOwner.trim() || 'Administrador',
        phone: fPhone.trim(),
        email: fEmail.trim(),
        city: fCity.trim(),
        address: fAddress.trim(),
        planModel: fPlanModel,
        agreedPrice: fAgreedPrice,
        totalPaid: fInitialPaid,
        pendingBalance: calculatedPending,
        pendingBalanceNote: fPendingNote.trim() || undefined,
        nextBillingDate: fNextBilling,
        anydeskId: fAnydesk.trim() || undefined,
        authorizedPcs: fPcs,
        includesCloud: fCloud,
        notes: fNotes.trim() || undefined,
      };
      updated.status = getComputedStatus(updated);
      setClients(prev => prev.map(c => (c.id === editingClient.id ? updated : c)));
      notify('Cliente Actualizado', `Los datos de ${updated.gymName} fueron guardados.`);
    } else {
      const newId = `CLI-${(clients.length + 1).toString().padStart(3, '0')}`;
      const newClient: SoftwareClient = {
        id: newId,
        gymName: fGymName.trim(),
        nit: fNit.trim() || 'N/A',
        ownerName: fOwner.trim() || 'Administrador',
        phone: fPhone.trim(),
        email: fEmail.trim(),
        city: fCity.trim(),
        address: fAddress.trim(),
        planModel: fPlanModel,
        status: 'activo',
        agreedPrice: fAgreedPrice,
        totalPaid: fInitialPaid,
        pendingBalance: calculatedPending,
        pendingBalanceNote:
          calculatedPending > 0
            ? fPendingNote.trim() || `Abonó ${formatCOP(fInitialPaid)}, saldo pendiente ${formatCOP(calculatedPending)}`
            : undefined,
        installDate: todayIso,
        nextBillingDate: fNextBilling,
        licenseKey: generateLicenseSerial(fGymName),
        installedVersion: vendor.currentSoftwareVersion,
        authorizedPcs: fPcs,
        anydeskId: fAnydesk.trim() || undefined,
        includesCloud: fCloud,
        notes: fNotes.trim() || undefined,
      };
      newClient.status = getComputedStatus(newClient);
      setClients(prev => [newClient, ...prev]);

      // Record initial payment if > 0
      if (fInitialPaid > 0) {
        const pay: ClientPayment = {
          id: `PAY-${Date.now()}`,
          receiptNumber: `FAC-${Math.floor(1000 + Math.random() * 9000)}`,
          clientId: newClient.id,
          gymName: newClient.gymName,
          date: new Date().toISOString(),
          amount: fInitialPaid,
          concept:
            fPlanModel === 'suscripcion_mensual'
              ? 'Suscripción Mensual'
              : fPlanModel === 'suscripcion_anual'
              ? 'Suscripción Anual'
              : 'Licencia Pago Único',
          paymentMethod: 'Bancolombia / Transferencia',
          notes:
            calculatedPending > 0
              ? `Pago inicial (Queda saldo pendiente de ${formatCOP(calculatedPending)})`
              : 'Pago completo de instalación',
        };
        setPayments(prev => [pay, ...prev]);
      }

      try {
        confetti({ particleCount: 70, spread: 70, origin: { y: 0.6 } });
      } catch {}
      notify('¡Nuevo Cliente Registrado!', `${newClient.gymName} agregado con licencia ${newClient.licenseKey}.`);
    }

    setIsClientModalOpen(false);
  };

  // Open Register Payment / Renewal Modal for a client
  const openPaymentModal = (client: SoftwareClient) => {
    setPaymentModalClient(client);
    if (client.pendingBalance > 0) {
      setPAmount(client.pendingBalance);
      setPConcept('Abono / Cuota Pendiente');
      setPExtendDays(0);
      setPNotes('Pago de saldo pendiente de licencia / mensualidad');
    } else if (client.planModel === 'suscripcion_mensual') {
      setPAmount(client.agreedPrice);
      setPConcept('Suscripción Mensual');
      setPExtendDays(30);
      setPNotes('Renovación de mes de suscripción');
    } else if (client.planModel === 'suscripcion_anual') {
      setPAmount(client.agreedPrice);
      setPConcept('Suscripción Anual');
      setPExtendDays(365);
      setPNotes('Renovación anual de suscripción');
    } else {
      setPAmount(120000);
      setPConcept('Soporte / Actualización');
      setPExtendDays(365);
      setPNotes('Mantenimiento y actualización de versión');
    }
    setPMethod('Nequi');
  };

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalClient || pAmount <= 0) return;

    const newPay: ClientPayment = {
      id: `PAY-${Date.now()}`,
      receiptNumber: `FAC-${Math.floor(1000 + Math.random() * 9000)}`,
      clientId: paymentModalClient.id,
      gymName: paymentModalClient.gymName,
      date: new Date().toISOString(),
      amount: pAmount,
      concept: pConcept,
      paymentMethod: pMethod,
      notes: pNotes.trim() || undefined,
    };

    setPayments(prev => [newPay, ...prev]);

    setClients(prev =>
      prev.map(c => {
        if (c.id !== paymentModalClient.id) return c;
        const newPending = Math.max(0, (c.pendingBalance || 0) - pAmount);
        let newNextDate = c.nextBillingDate;
        if (pExtendDays > 0) {
          const base =
            new Date(c.nextBillingDate) > new Date() ? new Date(c.nextBillingDate) : new Date();
          base.setDate(base.getDate() + pExtendDays);
          newNextDate = base.toISOString().split('T')[0];
        }
        const updated: SoftwareClient = {
          ...c,
          totalPaid: c.totalPaid + pAmount,
          pendingBalance: newPending,
          pendingBalanceNote: newPending === 0 ? undefined : c.pendingBalanceNote,
          nextBillingDate: newNextDate,
        };
        updated.status = getComputedStatus(updated);
        return updated;
      })
    );

    try {
      confetti({ particleCount: 55, spread: 60, origin: { y: 0.6 } });
    } catch {}
    notify('💰 Pago Registrado con Éxito', `Se recibieron ${formatCOP(pAmount)} de ${paymentModalClient.gymName}.`);
    setPaymentModalClient(null);
  };

  // Generate WhatsApp Link for Client Billing or Support
  const getClientWhatsAppUrl = (client: SoftwareClient, type: 'cobro' | 'licencia' | 'soporte') => {
    const cleanPhone = client.phone.replace(/\D/g, '');
    let msg = '';
    if (type === 'cobro') {
      if (client.pendingBalance > 0) {
        msg = `Hola *${client.ownerName}* (${client.gymName}), te saludo de *${vendor.vendorName}*. Te recordamos que tienes un saldo pendiente de *${formatCOP(client.pendingBalance)}* correspondiente a tu software *Titan Pulse Gym* (${client.pendingBalanceNote || 'Cuota pendiente'}). Puedes realizar el pago vía: ${vendor.paymentAccountsText}. ¡Muchas gracias!`;
      } else {
        msg = `Hola *${client.ownerName}* (${client.gymName}), te saludo de *${vendor.vendorName}*. Te recordamos que la suscripción de tu software *Titan Pulse Gym* tiene fecha de renovación el *${client.nextBillingDate}* por valor de *${formatCOP(client.agreedPrice)}*. Medios de pago: ${vendor.paymentAccountsText}. ¡Quedamos atentos!`;
      }
    } else if (type === 'licencia') {
      msg = `Hola *${client.ownerName}*, ¡bienvenido a *Titan Pulse Gym*! 🏋️‍♂️ Tu licencia oficial para *${client.gymName}* ha sido activada.\n\n🔑 *Serial de Licencia:* ${client.licenseKey}\n💻 *Versión:* ${client.installedVersion}\n📋 *Modalidad:* ${getPlanModelLabel(client.planModel)}\n\nCualquier duda o soporte técnico estamos a tu disposición.`;
    } else {
      msg = `Hola *${client.ownerName}* (${client.gymName}), te escribo de soporte técnico de *${vendor.vendorName}* para revisar cómo va todo con el software *Titan Pulse Gym*.`;
    }
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
  };

  // Export all CRM data to Excel
  const exportCrmToExcel = () => {
    const wb = XLSX.utils.book_new();
    const wsClients = XLSX.utils.json_to_sheet(
      clients.map(c => ({
        ID: c.id,
        Gimnasio: c.gymName,
        NIT: c.nit,
        Dueno: c.ownerName,
        WhatsApp: c.phone,
        Ciudad: c.city,
        Modalidad: getPlanModelLabel(c.planModel),
        ValorPactado: c.agreedPrice,
        TotalPagado: c.totalPaid,
        SaldoPendiente: c.pendingBalance,
        FechaInstalacion: c.installDate,
        ProximoCobro: c.nextBillingDate,
        SerialLicencia: c.licenseKey,
        AnyDesk: c.anydeskId || '',
      }))
    );
    XLSX.utils.book_append_sheet(wb, wsClients, 'Clientes_Gimnasios');

    const wsPayments = XLSX.utils.json_to_sheet(
      payments.map(p => ({
        Recibo: p.receiptNumber,
        Fecha: p.date,
        Gimnasio: p.gymName,
        Concepto: p.concept,
        MetodoPago: p.paymentMethod,
        Monto: p.amount,
        Notas: p.notes || '',
      }))
    );
    XLSX.utils.book_append_sheet(wb, wsPayments, 'Historial_Pagos');

    XLSX.writeFile(wb, `Titan_CRM_Clientes_${todayIso}.xlsx`);
    notify('Excel Exportado', 'Se descargó la base de datos comercial en formato Excel.');
  };

  // Filtered clients
  const filteredClients = clients.filter(c => {
    const q = clientSearch.toLowerCase();
    const matchesSearch =
      c.gymName.toLowerCase().includes(q) ||
      c.ownerName.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q) ||
      c.nit.toLowerCase().includes(q) ||
      c.licenseKey.toLowerCase().includes(q);
    if (!matchesSearch) return false;

    const st = getComputedStatus(c);
    if (clientFilter === 'deuda') return c.pendingBalance > 0;
    if (clientFilter === 'por_cobrar') return st === 'vencido_mora' || st === 'por_vencer' || c.pendingBalance > 0;
    if (clientFilter !== 'all') return c.planModel === clientFilter;
    return true;
  });

  // Add Support Ticket
  const handleAddTicket = (e: React.FormEvent) => {
    e.preventDefault();
    const targetClient = clients.find(c => c.id === tClientId) || clients[0];
    if (!targetClient || !tDesc.trim()) return;

    const newTicket: SupportTicket = {
      id: `TCK-${Date.now().toString().slice(-4)}`,
      clientId: targetClient.id,
      gymName: targetClient.gymName,
      createdAt: todayIso,
      type: tType,
      priority: tPriority,
      status: 'Pendiente',
      description: tDesc.trim(),
      anydeskId: targetClient.anydeskId,
    };
    setTickets(prev => [newTicket, ...prev]);
    setTDesc('');
    setIsTicketModalOpen(false);
    notify('Ticket de Soporte Creado', `Tarea registrada para ${targetClient.gymName}.`);
  };

  // Add Prospect Lead
  const handleAddProspect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prGymName.trim()) return;
    const newLead: ProspectLead = {
      id: `PRO-${Date.now().toString().slice(-4)}`,
      gymName: prGymName.trim(),
      contactName: prContact.trim() || 'Encargado',
      phone: prPhone.trim() || '+57 ',
      city: prCity.trim() || 'Colombia',
      interestedPlan: prPlan,
      quotedAmount: prQuote,
      stage: prStage,
      nextFollowUpDate: todayIso,
      notes: prNotes.trim() || undefined,
    };
    setProspects(prev => [newLead, ...prev]);
    setPrGymName('');
    setPrContact('');
    setPrPhone('');
    setPrNotes('');
    setIsProspectModalOpen(false);
    notify('Prospecto Agregado', `${newLead.gymName} añadido al embudo de ventas.`);
  };

  // Convert Prospect to Active Client in 1 click!
  const convertProspectToClient = (lead: ProspectLead) => {
    const newId = `CLI-${(clients.length + 1).toString().padStart(3, '0')}`;
    const d = new Date();
    d.setDate(d.getDate() + (lead.interestedPlan === 'suscripcion_mensual' ? 30 : 365));
    const converted: SoftwareClient = {
      id: newId,
      gymName: lead.gymName,
      nit: 'Pendiente',
      ownerName: lead.contactName,
      phone: lead.phone,
      email: '',
      city: lead.city,
      address: lead.city,
      planModel: lead.interestedPlan,
      status: 'activo',
      agreedPrice: lead.quotedAmount,
      totalPaid: lead.quotedAmount,
      pendingBalance: 0,
      installDate: todayIso,
      nextBillingDate: d.toISOString().split('T')[0],
      licenseKey: generateLicenseSerial(lead.gymName),
      installedVersion: vendor.currentSoftwareVersion,
      authorizedPcs: 1,
      includesCloud: false,
      notes: lead.notes,
    };
    setClients(prev => [converted, ...prev]);
    setPayments(prev => [
      {
        id: `PAY-${Date.now()}`,
        receiptNumber: `FAC-${Math.floor(1000 + Math.random() * 9000)}`,
        clientId: converted.id,
        gymName: converted.gymName,
        date: new Date().toISOString(),
        amount: lead.quotedAmount,
        concept:
          lead.interestedPlan === 'suscripcion_mensual' ? 'Suscripción Mensual' : 'Licencia Pago Único',
        paymentMethod: 'Bancolombia / Transferencia',
        notes: 'Venta cerrada desde Embudo de Prospectos',
      },
      ...prev,
    ]);
    setProspects(prev => prev.filter(p => p.id !== lead.id));
    try {
      confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } });
    } catch {}
    notify('🎉 ¡Venta Cerrada!', `${lead.gymName} ahora es un cliente activo con licencia ${converted.licenseKey}.`);
    setActiveTab('clients');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 border-2 border-indigo-500/70 rounded-2xl p-4 shadow-2xl flex items-center gap-3 max-w-sm animate-bounce">
          <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-extrabold text-white">{toastMsg.title}</h4>
            <p className="text-[11px] text-slate-300 mt-0.5">{toastMsg.text}</p>
          </div>
        </div>
      )}

      {/* Left Sidebar */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between shrink-0">
        <div>
          {/* Brand Header */}
          <div className="h-16 px-5 border-b border-slate-800 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 via-cyan-500 to-emerald-400 flex items-center justify-center shadow-lg">
              <ShieldCheck className="w-5 h-5 text-slate-950 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-black text-sm tracking-wide text-white truncate">TITAN CRM</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-bold">
                  VENDOR
                </span>
              </div>
              <p className="text-[10px] text-slate-400 truncate">Gestor de Clientes & Licencias</p>
            </div>
          </div>

          {/* Nav Menu */}
          <nav className="p-3 space-y-1">
            {[
              { id: 'dashboard', label: 'Dashboard Comercial', icon: <LayoutDashboard className="w-4 h-4" /> },
              {
                id: 'clients',
                label: 'Mis Clientes (Gimnasios)',
                icon: <Building2 className="w-4 h-4" />,
                badge: clients.length,
              },
              { id: 'licenses', label: 'Licencias & Versiones', icon: <KeyRound className="w-4 h-4" /> },
              { id: 'payments', label: 'Ingresos & Cobros', icon: <DollarSign className="w-4 h-4" /> },
              {
                id: 'support',
                label: 'Soporte & AnyDesk',
                icon: <Wrench className="w-4 h-4" />,
                badge: tickets.filter(t => t.status !== 'Resuelto').length || undefined,
              },
              {
                id: 'prospects',
                label: 'Prospectos & Ventas',
                icon: <Target className="w-4 h-4" />,
                badge: prospects.length || undefined,
              },
              { id: 'settings', label: 'Mi Empresa & Tarifas', icon: <Settings className="w-4 h-4" /> },
            ].map(item => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id as NavSection)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    active
                      ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={active ? 'text-indigo-400' : 'text-slate-500'}>{item.icon}</span>
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-300 border border-slate-700 font-mono">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Quick CTA Bottom Card */}
        <div className="p-4 border-t border-slate-800 space-y-3">
          <button
            onClick={openCreateClient}
            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-indigo-500 via-cyan-500 to-emerald-400 text-slate-950 font-black text-xs shadow-lg hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>+ Registrar Nuevo Cliente</span>
          </button>

          <div className="text-[10px] text-slate-500 text-center font-mono">
            Respaldo Automático Activo • {vendor.currentSoftwareVersion}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-slate-900/80 backdrop-blur border-b border-slate-800 px-6 flex items-center justify-between">
          <div>
            <h1 className="text-sm font-black text-white tracking-wide uppercase">
              {vendor.vendorName} — Panel de Control de Clientes
            </h1>
            <p className="text-[11px] text-slate-400">
              Control de suscripciones mensuales, licencias de pago único, cuotas pendientes y soporte remoto.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => generateVendorFinancialReportPdf(clients, payments, vendor)}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 hover:border-indigo-500/50 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-all"
            >
              <FileText className="w-4 h-4 text-indigo-400" />
              <span>Reporte PDF</span>
            </button>

            <button
              onClick={exportCrmToExcel}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 hover:border-emerald-500/50 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-all"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>Exportar Excel</span>
            </button>
          </div>
        </header>

        {/* Dynamic Section Content */}
        <main className="flex-1 p-6 max-w-7xl w-full mx-auto space-y-6 overflow-y-auto">
          {/* 1. DASHBOARD COMERCIAL */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Top KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl p-5 shadow-xl">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-400 uppercase">Total Recaudado</span>
                    <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400">
                      <DollarSign className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-emerald-400 font-mono mt-2">
                    {formatCOP(totalCollected)}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {payments.length} pagos recibidos en total
                  </p>
                </div>

                <div className="bg-slate-900 border border-indigo-500/30 rounded-2xl p-5 shadow-xl">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-400 uppercase">Ingreso Mensual (MRR)</span>
                    <div className="p-2 rounded-xl bg-indigo-500/15 text-indigo-400">
                      <TrendingUp className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-indigo-400 font-mono mt-2">
                    {formatCOP(mrr)} / mes
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Proyección anual: {formatCOP(mrr * 12)}
                  </p>
                </div>

                <div className="bg-slate-900 border border-amber-500/30 rounded-2xl p-5 shadow-xl">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-400 uppercase">Saldo por Cobrar</span>
                    <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400">
                      <HandCoins className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-amber-400 font-mono mt-2">
                    {formatCOP(totalReceivable)}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Cuotas de licencias o meses pendientes
                  </p>
                </div>

                <div className="bg-slate-900 border border-cyan-500/30 rounded-2xl p-5 shadow-xl">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-400 uppercase">Gimnasios Clientes</span>
                    <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-400">
                      <Building2 className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-white font-mono mt-2">
                    {clients.length} instalados
                  </div>
                  <p className="text-[11px] text-cyan-400 mt-1">
                    +{prospects.length} prospectos en negociación
                  </p>
                </div>
              </div>

              {/* Alerts Table: Clients with upcoming renewal, overdue or pending balance */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-white">
                        Agenda de Cobros: Suscripciones por Renovar & Saldos Pendientes
                      </h3>
                      <p className="text-xs text-slate-400">
                        Clientes que deben cuota de licencia o cuya mensualidad vence pronto
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveTab('clients')}
                    className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                  >
                    <span>Ver todos los clientes</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
                      <tr>
                        <th className="py-3 px-3">Gimnasio Cliente</th>
                        <th className="py-3 px-3">Dueño / Contacto</th>
                        <th className="py-3 px-3">Modalidad</th>
                        <th className="py-3 px-3">Estado / Deuda</th>
                        <th className="py-3 px-3">Fecha Corte</th>
                        <th className="py-3 px-3 text-right">Acciones Rápidas</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {clientsNeedingAttention.length > 0 ? (
                        clientsNeedingAttention.map(client => {
                          const days = getDaysUntil(client.nextBillingDate);
                          return (
                            <tr key={client.id} className="hover:bg-slate-800/40">
                              <td className="py-3 px-3">
                                <span className="font-bold text-white block">{client.gymName}</span>
                                <span className="text-[10px] text-slate-400">{client.city} • {client.licenseKey}</span>
                              </td>
                              <td className="py-3 px-3">
                                <span className="text-slate-200 font-semibold block">{client.ownerName}</span>
                                <span className="text-[10px] font-mono text-slate-400">{client.phone}</span>
                              </td>
                              <td className="py-3 px-3">
                                <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300 text-[11px] font-semibold">
                                  {getPlanModelLabel(client.planModel)}
                                </span>
                              </td>
                              <td className="py-3 px-3">
                                {client.pendingBalance > 0 ? (
                                  <div>
                                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold">
                                      💰 Debe {formatCOP(client.pendingBalance)}
                                    </span>
                                    {client.pendingBalanceNote && (
                                      <span className="block text-[10px] text-slate-400 mt-0.5">
                                        {client.pendingBalanceNote}
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                      days < 0
                                        ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                                        : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                                    }`}
                                  >
                                    {days < 0 ? `Vencido hace ${Math.abs(days)}d` : `Vence en ${days} días`}
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-3 font-mono text-slate-300">
                                {client.nextBillingDate}
                              </td>
                              <td className="py-3 px-3 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <a
                                    href={getClientWhatsAppUrl(client, 'cobro')}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25 font-bold text-xs flex items-center gap-1"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                    <span>Cobrar WA</span>
                                  </a>

                                  <button
                                    onClick={() => openPaymentModal(client)}
                                    className="px-3 py-1.5 rounded-xl bg-indigo-500 text-white font-bold text-xs hover:bg-indigo-400 flex items-center gap-1"
                                  >
                                    <DollarSign className="w-3.5 h-3.5" />
                                    <span>Registrar Pago</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-slate-500">
                            ¡Excelente! Todos tus clientes están al día en sus pagos.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 2. MIS CLIENTES (GIMNASIOS INSTALADOS) */}
          {activeTab === 'clients' && (
            <div className="space-y-5">
              {/* Filter & Search Bar */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { id: 'all', label: `Todos (${clients.length})` },
                      { id: 'pago_unico', label: '💎 Pago Único (Licencia)' },
                      { id: 'suscripcion_mensual', label: '📅 Suscripción Mensual' },
                      { id: 'suscripcion_anual', label: '📆 Suscripción Anual' },
                      { id: 'deuda', label: `💰 Con Saldo Pendiente (${clients.filter(c => c.pendingBalance > 0).length})` },
                    ].map(tab => (
                      <button
                        key={tab.id}
                        onClick={() => setClientFilter(tab.id as typeof clientFilter)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                          clientFilter === tab.id
                            ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                            : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={openCreateClient}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 text-slate-950 font-black text-xs flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Nuevo Gimnasio Cliente</span>
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
                  <input
                    type="text"
                    value={clientSearch}
                    onChange={e => setClientSearch(e.target.value)}
                    placeholder="Buscar por nombre del gimnasio, dueño, ciudad, NIT o serial de licencia..."
                    className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl pl-9 pr-4 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Clients Cards Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredClients.map(client => {
                  const st = getComputedStatus(client);
                  const days = getDaysUntil(client.nextBillingDate);

                  return (
                    <div
                      key={client.id}
                      className="bg-slate-900 border border-slate-800 hover:border-indigo-500/40 rounded-2xl p-5 flex flex-col justify-between shadow-xl transition-all"
                    >
                      <div>
                        {/* Card Top Row */}
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-base font-black text-white">{client.gymName}</h3>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                  st === 'activo' && client.pendingBalance === 0
                                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                    : st === 'vencido_mora'
                                    ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                                    : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                }`}
                              >
                                {st === 'activo' && client.pendingBalance === 0
                                  ? 'Al Día'
                                  : st === 'vencido_mora'
                                  ? 'En Mora / Vencido'
                                  : client.pendingBalance > 0
                                  ? `Debe ${formatCOP(client.pendingBalance)}`
                                  : 'Por Renovar'}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">
                              Dueño: <strong className="text-slate-200">{client.ownerName}</strong> • NIT: {client.nit} • {client.city}
                            </p>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => openEditClient(client)}
                              className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white"
                              title="Editar cliente"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                if (window.confirm(`¿Eliminar a ${client.gymName} del CRM?`)) {
                                  setClients(prev => prev.filter(c => c.id !== client.id));
                                }
                              }}
                              className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-500 hover:text-rose-400"
                              title="Eliminar cliente"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* License & AnyDesk Bar */}
                        <div className="mt-3 p-2.5 rounded-xl bg-slate-950 border border-slate-800/90 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5">
                            <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="font-mono font-bold text-emerald-400">{client.licenseKey}</span>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(client.licenseKey);
                                notify('Serial Copiado', client.licenseKey);
                              }}
                              className="text-slate-500 hover:text-white p-0.5"
                              title="Copiar serial de licencia"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          </div>

                          {client.anydeskId && (
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(client.anydeskId || '');
                                notify('AnyDesk Copiado', `ID ${client.anydeskId} copiado al portapapeles.`);
                              }}
                              className="flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 font-mono text-[11px] hover:bg-indigo-500/25"
                              title="Clic para copiar ID de AnyDesk"
                            >
                              <Monitor className="w-3 h-3" />
                              <span>AnyDesk: {client.anydeskId}</span>
                            </button>
                          )}
                        </div>

                        {/* Financial & Dates Grid */}
                        <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                            <span className="text-[10px] text-slate-500 block uppercase font-bold">Modalidad</span>
                            <span className="font-bold text-white text-[11px]">{getPlanModelLabel(client.planModel)}</span>
                            <span className="block text-[11px] text-indigo-400 font-mono font-bold">
                              {formatCOP(client.agreedPrice)}
                            </span>
                          </div>

                          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                            <span className="text-[10px] text-slate-500 block uppercase font-bold">Pagado / Deuda</span>
                            <span className="font-bold text-emerald-400 font-mono block text-[11px]">
                              Pagó: {formatCOP(client.totalPaid)}
                            </span>
                            <span
                              className={`block text-[11px] font-mono font-bold ${
                                client.pendingBalance > 0 ? 'text-amber-400' : 'text-slate-500'
                              }`}
                            >
                              Debe: {formatCOP(client.pendingBalance)}
                            </span>
                          </div>

                          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                            <span className="text-[10px] text-slate-500 block uppercase font-bold">Próximo Cobro</span>
                            <span className="font-bold text-white font-mono text-[11px] block">
                              {client.planModel === 'pago_unico' && client.pendingBalance === 0
                                ? 'Vitalicia'
                                : client.nextBillingDate}
                            </span>
                            <span className="block text-[10px] text-slate-400">
                              {client.planModel === 'pago_unico'
                                ? `${client.authorizedPcs} PC • ${client.installedVersion}`
                                : days < 0
                                ? `Venció hace ${Math.abs(days)}d`
                                : `En ${days} días`}
                            </span>
                          </div>
                        </div>

                        {client.pendingBalanceNote && (
                          <div className="mt-2.5 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300">
                            📌 <strong>Nota de cobro:</strong> {client.pendingBalanceNote}
                          </div>
                        )}
                      </div>

                      {/* Card Bottom Action Buttons */}
                      <div className="mt-4 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => openPaymentModal(client)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-1 transition-all"
                          >
                            <DollarSign className="w-3.5 h-3.5" />
                            <span>{client.pendingBalance > 0 ? 'Cobrar Saldo' : 'Registrar Pago'}</span>
                          </button>

                          <button
                            onClick={() => generateClientLicenseAndInvoicePdf(client, vendor)}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 hover:border-indigo-500 text-slate-200 font-bold text-xs flex items-center gap-1"
                            title="Descargar Certificado de Licencia y Cuenta de Cobro en PDF"
                          >
                            <FileText className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Licencia PDF</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <a
                            href={getClientWhatsAppUrl(client, 'cobro')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25 font-bold text-xs flex items-center gap-1"
                            title="Enviar recordatorio de pago por WhatsApp"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Cobrar WA</span>
                          </a>

                          <a
                            href={getClientWhatsAppUrl(client, 'licencia')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 hover:text-white font-semibold text-xs"
                            title="Enviar datos de licencia por WhatsApp"
                          >
                            Enviar Serial
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. GENERADOR DE LICENCIAS & CONTROL DE VERSIONES */}
          {activeTab === 'licenses' && (
            <div className="space-y-6">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-400">
                    <KeyRound className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-white">
                      Generador Rápido de Seriales de Licencia (Titan Pulse Gym)
                    </h2>
                    <p className="text-xs text-slate-400">
                      Genera claves únicas vinculadas al nombre del gimnasio para sus certificados y entregas
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      Nombre del Gimnasio Cliente
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Mega Gym Fitness"
                      value={genGymName}
                      onChange={e => setGenGymName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      Serial Generado
                    </label>
                    <div className="flex items-center justify-between bg-slate-950 border border-emerald-500/40 rounded-xl px-3.5 py-2.5">
                      <span className="font-mono font-black text-sm text-emerald-400">{generatedKey}</span>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(generatedKey);
                          notify('Serial Copiado', generatedKey);
                        }}
                        className="text-xs text-slate-300 hover:text-white flex items-center gap-1"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar</span>
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={() => setGeneratedKey(generateLicenseSerial(genGymName || 'PRO'))}
                    className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Generar Nuevo Serial</span>
                  </button>
                </div>
              </div>

              {/* Versions Installed per Client */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-black text-white">
                      Control de Versiones del Instalador (.exe) en Clientes
                    </h3>
                    <p className="text-xs text-slate-400">
                      Versión actual de producción: <strong className="text-emerald-400">{vendor.currentSoftwareVersion}</strong>
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
                      <tr>
                        <th className="py-3 px-3">Gimnasio</th>
                        <th className="py-3 px-3">Serial de Licencia</th>
                        <th className="py-3 px-3">PCs Autorizados</th>
                        <th className="py-3 px-3">Versión Instalada</th>
                        <th className="py-3 px-3">AnyDesk ID</th>
                        <th className="py-3 px-3 text-right">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {clients.map(c => (
                        <tr key={c.id} className="hover:bg-slate-800/40">
                          <td className="py-3 px-3 font-bold text-white">{c.gymName}</td>
                          <td className="py-3 px-3 font-mono text-emerald-400">{c.licenseKey}</td>
                          <td className="py-3 px-3">{c.authorizedPcs} PC(s)</td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-mono font-bold">
                              {c.installedVersion}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-mono text-slate-300">{c.anydeskId || 'No registrado'}</td>
                          <td className="py-3 px-3 text-right">
                            <button
                              onClick={() => generateClientLicenseAndInvoicePdf(c, vendor)}
                              className="px-3 py-1 rounded-lg bg-slate-950 border border-slate-700 hover:border-emerald-500 text-xs font-bold text-slate-200"
                            >
                              Descargar Certificado PDF
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 4. LIBRO DE INGRESOS & COBROS */}
          {activeTab === 'payments' && (
            <div className="space-y-5">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-black text-white">Libro Contable de Ingresos por Software</h2>
                  <p className="text-xs text-slate-400">
                    Todos los pagos recibidos por ventas de licencias, abonos y renovaciones mensuales
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-right">
                    <span className="text-[10px] font-bold uppercase text-emerald-300 block">Total Recaudado</span>
                    <span className="text-lg font-black text-emerald-400 font-mono">{formatCOP(totalCollected)}</span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Recibo</th>
                      <th className="py-3 px-4">Fecha</th>
                      <th className="py-3 px-4">Gimnasio Cliente</th>
                      <th className="py-3 px-4">Concepto</th>
                      <th className="py-3 px-4">Medio de Pago</th>
                      <th className="py-3 px-4">Notas</th>
                      <th className="py-3 px-4 text-right">Valor Recibido</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {payments.map(p => (
                      <tr key={p.id} className="hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-mono font-bold text-indigo-400">{p.receiptNumber}</td>
                        <td className="py-3 px-4 font-mono text-slate-400">
                          {new Date(p.date).toLocaleDateString('es-CO')}
                        </td>
                        <td className="py-3 px-4 font-bold text-white">{p.gymName}</td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300 font-semibold">
                            {p.concept}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-300">{p.paymentMethod}</td>
                        <td className="py-3 px-4 text-slate-400">{p.notes || '-'}</td>
                        <td className="py-3 px-4 text-right font-mono font-black text-emerald-400">
                          +{formatCOP(p.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 5. SOPORTE TÉCNICO & ANYDESK */}
          {activeTab === 'support' && (
            <div className="space-y-5">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-black text-white">
                    Bitácora de Soporte Técnico, Instalaciones & AnyDesk
                  </h2>
                  <p className="text-xs text-slate-400">
                    Lleva el control de instalaciones, capacitaciones o ajustes solicitados por cada gimnasio
                  </p>
                </div>

                <button
                  onClick={() => {
                    setTClientId(clients[0]?.id || '');
                    setIsTicketModalOpen(true);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 text-slate-950 font-black text-xs flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Nueva Tarea / Soporte</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {tickets.map(t => (
                  <div
                    key={t.id}
                    className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                          {t.type}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            t.status === 'Resuelto'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {t.status}
                        </span>
                      </div>

                      <h4 className="text-sm font-black text-white mt-2">{t.gymName}</h4>
                      <p className="text-xs text-slate-300 mt-1">{t.description}</p>
                    </div>

                    <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                      {t.anydeskId ? (
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(t.anydeskId || '');
                            notify('AnyDesk Copiado', t.anydeskId || '');
                          }}
                          className="font-mono text-indigo-400 hover:underline flex items-center gap-1"
                        >
                          <Monitor className="w-3.5 h-3.5" />
                          <span>AnyDesk: {t.anydeskId}</span>
                        </button>
                      ) : (
                        <span className="text-slate-500">Sin AnyDesk</span>
                      )}

                      <div className="flex items-center gap-2">
                        {t.status !== 'Resuelto' && (
                          <button
                            onClick={() =>
                              setTickets(prev =>
                                prev.map(item =>
                                  item.id === t.id ? { ...item, status: 'Resuelto' } : item
                                )
                              )
                            }
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-400 font-bold text-xs"
                          >
                            ✓ Marcar Resuelto
                          </button>
                        )}
                        <button
                          onClick={() => setTickets(prev => prev.filter(item => item.id !== t.id))}
                          className="text-slate-500 hover:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. PROSPECTOS & EMBUDO DE VENTAS */}
          {activeTab === 'prospects' && (
            <div className="space-y-5">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-black text-white">
                    Embudo de Ventas & Gimnasios Interesados (Prospectos)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Registra los gimnasios a los que les muestras la app y conviértelos en clientes activos con 1 clic
                  </p>
                </div>

                <button
                  onClick={() => setIsProspectModalOpen(true)}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-black text-xs flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Agregar Gimnasio Prospecto</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {prospects.map(lead => (
                  <div
                    key={lead.id}
                    className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                          Etapa: {lead.stage}
                        </span>
                        <span className="font-mono font-bold text-emerald-400 text-xs">
                          Cotizado: {formatCOP(lead.quotedAmount)}
                        </span>
                      </div>

                      <h3 className="text-base font-black text-white mt-2">{lead.gymName}</h3>
                      <p className="text-xs text-slate-400">
                        Contacto: <strong className="text-slate-200">{lead.contactName}</strong> • {lead.phone} • {lead.city}
                      </p>
                      <p className="text-xs text-indigo-300 mt-1 font-semibold">
                        Interesado en: {getPlanModelLabel(lead.interestedPlan)}
                      </p>
                      {lead.notes && (
                        <p className="mt-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300">
                          {lead.notes}
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <a
                        href={`https://wa.me/${lead.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                          `Hola *${lead.contactName}*, te saludo de *${vendor.vendorName}*. Te escribo respecto al software *Titan Pulse Gym* para *${lead.gymName}* (${getPlanModelLabel(
                            lead.interestedPlan
                          )} por ${formatCOP(lead.quotedAmount)}). ¿Cuándo te queda bien que hagamos la instalación?`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-bold text-xs flex items-center gap-1"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Enviar Propuesta WA</span>
                      </a>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => convertProspectToClient(lead)}
                          className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-black text-xs flex items-center gap-1"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>¡Cerrado! Convertir en Cliente</span>
                        </button>
                        <button
                          onClick={() => setProspects(prev => prev.filter(p => p.id !== lead.id))}
                          className="p-1.5 text-slate-500 hover:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. CONFIGURACIÓN DE TU EMPRESA & TARIFAS */}
          {activeTab === 'settings' && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-3xl space-y-5 shadow-xl">
              <div>
                <h2 className="text-lg font-black text-white">
                  Configuración de Tu Marca Comercial & Cuentas de Cobro
                </h2>
                <p className="text-xs text-slate-400">
                  Estos datos aparecen automáticamente en tus Certificados de Licencia PDF y recordatorios de WhatsApp
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Tu Nombre o Marca de Software
                  </label>
                  <input
                    type="text"
                    value={vendor.vendorName}
                    onChange={e => setVendor({ ...vendor, vendorName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Tu Cédula / NIT (Para Cuentas de Cobro PDF)
                  </label>
                  <input
                    type="text"
                    value={vendor.vendorNitOrId}
                    onChange={e => setVendor({ ...vendor, vendorNitOrId: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Tu WhatsApp de Ventas y Soporte
                  </label>
                  <input
                    type="text"
                    value={vendor.vendorPhone}
                    onChange={e => setVendor({ ...vendor, vendorPhone: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Versión Actual del Instalador (.exe)
                  </label>
                  <input
                    type="text"
                    value={vendor.currentSoftwareVersion}
                    onChange={e => setVendor({ ...vendor, currentSoftwareVersion: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-emerald-400 font-mono font-bold"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Tus Cuentas Nequi / Daviplata / Bancolombia (Incluido en PDF y WhatsApp)
                  </label>
                  <input
                    type="text"
                    value={vendor.paymentAccountsText}
                    onChange={e => setVendor({ ...vendor, paymentAccountsText: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Precio Base Mensualidad (COP)
                  </label>
                  <input
                    type="number"
                    step="5000"
                    value={vendor.defaultMonthlyPrice}
                    onChange={e => setVendor({ ...vendor, defaultMonthlyPrice: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs font-mono font-bold text-indigo-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Precio Base Anualidad (COP)
                  </label>
                  <input
                    type="number"
                    step="10000"
                    value={vendor.defaultAnnualPrice}
                    onChange={e => setVendor({ ...vendor, defaultAnnualPrice: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs font-mono font-bold text-cyan-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Precio Base Pago Único (COP)
                  </label>
                  <input
                    type="number"
                    step="10000"
                    value={vendor.defaultSinglePaymentPrice}
                    onChange={e =>
                      setVendor({ ...vendor, defaultSinglePaymentPrice: Number(e.target.value) })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs font-mono font-bold text-emerald-400"
                  />
                </div>
              </div>

              {/* Clean Production Database Buttons */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <h4 className="text-xs font-bold text-white uppercase">
                  Administración de Base de Datos del CRM
                </h4>
                <p className="text-[11px] text-slate-400">
                  Puedes vaciar los clientes de ejemplo para empezar tu contabilidad real desde cero, o restaurar los ejemplos cuando quieras.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('¿Vaciar todos los clientes de ejemplo para iniciar tu CRM en blanco?')) {
                        setClients([]);
                        setPayments([]);
                        setTickets([]);
                        setProspects([]);
                        notify('CRM Limpio', 'Base de datos lista para registrar tus primeros clientes reales.');
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/25 text-xs font-bold"
                  >
                    🚀 Vaciar Ejemplos (Empezar CRM desde Cero)
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('¿Restaurar clientes de ejemplo?')) {
                        setClients(SEED_CLIENTS);
                        setPayments(SEED_PAYMENTS);
                        setTickets(SEED_TICKETS);
                        setProspects(SEED_PROSPECTS);
                        notify('Ejemplos Restaurados', 'Datos de muestra cargados.');
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 text-xs font-semibold"
                  >
                    Cargar Datos de Ejemplo
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* MODAL 1: CREATE / EDIT CLIENT */}
      {isClientModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <div>
                <h3 className="text-base font-black text-white">
                  {editingClient ? `Editar Cliente: ${editingClient.gymName}` : '+ Registrar Nuevo Gimnasio Cliente'}
                </h3>
                <p className="text-xs text-slate-400">
                  Configura la licencia, el modelo de cobro y si dejó algún saldo pendiente
                </p>
              </div>
              <button onClick={() => setIsClientModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveClient} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Nombre del Gimnasio *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Gimnasio Sparta Fitness"
                    value={fGymName}
                    onChange={e => setFGymName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">NIT o Cédula del Cliente</label>
                  <input
                    type="text"
                    placeholder="Ej. 901.234.567-8"
                    value={fNit}
                    onChange={e => setFNit(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Nombre del Dueño / Contacto *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Andrés Restrepo"
                    value={fOwner}
                    onChange={e => setFOwner(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">WhatsApp / Teléfono *</label>
                  <input
                    type="text"
                    required
                    placeholder="+57 310 000 0000"
                    value={fPhone}
                    onChange={e => setFPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Ciudad</label>
                  <input
                    type="text"
                    value={fCity}
                    onChange={e => setFCity(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Dirección del Gimnasio</label>
                  <input
                    type="text"
                    placeholder="Calle / Carrera..."
                    value={fAddress}
                    onChange={e => setFAddress(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              {/* Plan Model Selection */}
              <div>
                <label className="block text-xs font-bold text-indigo-400 uppercase mb-1.5">
                  Modalidad Vendida
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'pago_unico', label: '💎 Pago Único', sub: 'Licencia Vitalicia' },
                    { id: 'suscripcion_mensual', label: '📅 Mensual', sub: 'Pago cada 30d' },
                    { id: 'suscripcion_anual', label: '📆 Anual', sub: 'Pago cada 365d' },
                    { id: 'demo_prueba', label: '🧪 Demo / Prueba', sub: '7-15 días gratis' },
                  ].map(m => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handlePlanChangeInForm(m.id as LicensePlanModel)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        fPlanModel === m.id
                          ? 'border-indigo-500 bg-indigo-500/20 text-white'
                          : 'border-slate-800 bg-slate-950 text-slate-400'
                      }`}
                    >
                      <div className="text-xs font-bold">{m.label}</div>
                      <div className="text-[10px] text-slate-400">{m.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Pricing & Installments (Paga Después / Abono) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Precio Total Pactado (COP)
                  </label>
                  <input
                    type="number"
                    step="5000"
                    value={fAgreedPrice}
                    onChange={e => setFAgreedPrice(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-emerald-400 mb-1">
                    ¿Cuánto Pagó / Abonó Hoy?
                  </label>
                  <input
                    type="number"
                    step="5000"
                    value={fInitialPaid}
                    onChange={e => setFInitialPaid(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-emerald-500/50 rounded-xl px-3 py-2 text-xs font-bold text-emerald-400 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-amber-400 mb-1">
                    Saldo Pendiente (Paga Después)
                  </label>
                  <div className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-amber-400 font-mono">
                    {formatCOP(Math.max(0, fAgreedPrice - fInitialPaid))}
                  </div>
                </div>

                {fAgreedPrice > fInitialPaid && (
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-amber-300 mb-1">
                      Acuerdo de Pago del Saldo Pendiente (Cuándo paga el resto)
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Pagó la mitad al instalar, paga el resto el día 15 por Nequi"
                      value={fPendingNote}
                      onChange={e => setFPendingNote(e.target.value)}
                      className="w-full bg-slate-900 border border-amber-500/40 rounded-xl px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                )}
              </div>

              {/* Technical Info: Next billing, AnyDesk, PCs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Fecha Próximo Cobro / Renovación
                  </label>
                  <input
                    type="date"
                    value={fNextBilling}
                    onChange={e => setFNextBilling(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    ID de AnyDesk / TeamViewer
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. 1 234 567 890"
                    value={fAnydesk}
                    onChange={e => setFAnydesk(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Computadores Autorizados
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={fPcs}
                    onChange={e => setFPcs(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsClientModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-400 text-slate-950 font-black text-xs"
                >
                  {editingClient ? 'Guardar Cambios' : 'Crear Cliente & Generar Licencia'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: REGISTER PAYMENT / SETTLE BALANCE / RENEW SUBSCRIPTION */}
      {paymentModalClient && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <div>
                <h3 className="text-base font-black text-white">
                  💵 Registrar Pago: {paymentModalClient.gymName}
                </h3>
                <p className="text-xs text-slate-400">
                  {paymentModalClient.pendingBalance > 0
                    ? `Saldo pendiente actual: ${formatCOP(paymentModalClient.pendingBalance)}`
                    : `Renovación de ${getPlanModelLabel(paymentModalClient.planModel)}`}
                </p>
              </div>
              <button onClick={() => setPaymentModalClient(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmPayment} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Concepto del Pago</label>
                <select
                  value={pConcept}
                  onChange={e => setPConcept(e.target.value as ClientPayment['concept'])}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="Abono / Cuota Pendiente">Abono / Cuota de Saldo Pendiente</option>
                  <option value="Suscripción Mensual">Renovación Suscripción Mensual (+30 días)</option>
                  <option value="Suscripción Anual">Renovación Suscripción Anual (+365 días)</option>
                  <option value="Licencia Pago Único">Pago Licencia Vitalicia</option>
                  <option value="Soporte / Actualización">Soporte Técnico / Actualización .exe</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Monto Recibido (COP) *</label>
                  <input
                    type="number"
                    step="5000"
                    required
                    value={pAmount}
                    onChange={e => setPAmount(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-emerald-500/50 rounded-xl px-3 py-2 text-sm font-black text-emerald-400 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Extender Vigencia</label>
                  <select
                    value={pExtendDays}
                    onChange={e => setPExtendDays(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white"
                  >
                    <option value={0}>No cambiar fecha corte (Solo abono)</option>
                    <option value={30}>+30 Días (1 Mes)</option>
                    <option value={90}>+90 Días (Trimestre)</option>
                    <option value={365}>+365 Días (1 Año)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Medio de Pago</label>
                <select
                  value={pMethod}
                  onChange={e => setPMethod(e.target.value as CrmPaymentMethod)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="Nequi">Nequi</option>
                  <option value="Bancolombia / Transferencia">Bancolombia / Transferencia</option>
                  <option value="Daviplata">Daviplata</option>
                  <option value="Efectivo">Efectivo</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Nota / Observación</label>
                <input
                  type="text"
                  value={pNotes}
                  onChange={e => setPNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setPaymentModalClient(null)}
                  className="px-4 py-2 rounded-xl text-xs text-slate-400"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs"
                >
                  Confirmar Ingreso
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: NEW SUPPORT TICKET */}
      {isTicketModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-base font-black text-white mb-3">+ Registrar Tarea o Soporte Técnico</h3>
            <form onSubmit={handleAddTicket} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Gimnasio Cliente</label>
                <select
                  value={tClientId}
                  onChange={e => setTClientId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                >
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.gymName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Tipo</label>
                  <select
                    value={tType}
                    onChange={e => setTType(e.target.value as SupportTicket['type'])}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="Soporte AnyDesk">Soporte AnyDesk</option>
                    <option value="Instalación Inicial">Instalación Inicial</option>
                    <option value="Actualización .exe">Actualización .exe</option>
                    <option value="Mejora / Personalización">Mejora / Personalización</option>
                    <option value="Capacitación">Capacitación</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Prioridad</label>
                  <select
                    value={tPriority}
                    onChange={e => setTPriority(e.target.value as SupportTicket['priority'])}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="Alta">Alta</option>
                    <option value="Media">Media</option>
                    <option value="Baja">Baja</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Descripción *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Detalle de lo que solicita el cliente..."
                  value={tDesc}
                  onChange={e => setTDesc(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsTicketModalOpen(false)}
                  className="px-4 py-2 text-xs text-slate-400"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-500 text-white font-bold text-xs"
                >
                  Guardar Tarea
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: NEW PROSPECT LEAD */}
      {isProspectModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-base font-black text-white mb-3">+ Agregar Gimnasio Prospecto</h3>
            <form onSubmit={handleAddProspect} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Nombre del Gimnasio *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Power Gym Sur"
                  value={prGymName}
                  onChange={e => setPrGymName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Persona de Contacto</label>
                  <input
                    type="text"
                    placeholder="Nombre del dueño"
                    value={prContact}
                    onChange={e => setPrContact(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">WhatsApp</label>
                  <input
                    type="text"
                    placeholder="+57 310..."
                    value={prPhone}
                    onChange={e => setPrPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Plan Cotizado</label>
                  <select
                    value={prPlan}
                    onChange={e => setPrPlan(e.target.value as LicensePlanModel)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="pago_unico">Licencia Pago Único</option>
                    <option value="suscripcion_mensual">Suscripción Mensual</option>
                    <option value="suscripcion_anual">Suscripción Anual</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Valor Cotizado (COP)</label>
                  <input
                    type="number"
                    step="10000"
                    value={prQuote}
                    onChange={e => setPrQuote(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-emerald-400 font-mono font-bold"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Etapa Actual</label>
                <select
                  value={prStage}
                  onChange={e => setPrStage(e.target.value as ProspectLead['stage'])}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="Por Contactar">Por Contactar</option>
                  <option value="Demo Mostrada">Demo Mostrada</option>
                  <option value="Cotización Enviada">Cotización Enviada</option>
                  <option value="En Negociación">En Negociación</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Notas</label>
                <textarea
                  rows={2}
                  value={prNotes}
                  onChange={e => setPrNotes(e.target.value)}
                  placeholder="Observaciones de la visita o negociación..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsProspectModalOpen(false)}
                  className="px-4 py-2 text-xs text-slate-400"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs"
                >
                  Guardar Prospecto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
