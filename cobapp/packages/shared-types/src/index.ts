// Auth & RBAC
export type Role =
  | "SUPER_ADMIN"
  | "COMPANY_ADMIN"
  | "COMPANY_USER"
  | "AGENT"
  | "READONLY";

export interface TokenPayload {
  sub: string;
  tenantId: string;
  role: Role;
  permissions: string[];
  iat: number;
  exp: number;
}

// Company & Wallet
export type Plan = "STARTER" | "PROFESSIONAL" | "ENTERPRISE";

export type Channel = "EMAIL" | "SMS" | "WHATSAPP" | "PHONE_CALL" | "LETTER";

export interface AIConfig {
  maxDiscountPercent: number;
  maxInstallments: number;
  tone: "FIRM" | "EMPATHETIC" | "FLEXIBLE";
  escalateAfterAttempts: number;
  allowedChannels: Channel[];
}

export interface BillingStep {
  order: number;
  triggerDays: number;
  channels: Channel[];
  template: string;
  useAI: boolean;
  assignToAgent: boolean;
}

export interface BillingRule {
  id: string;
  walletId: string;
  name: string;
  steps: BillingStep[];
}

export interface Company {
  id: string;
  name: string;
  cnpj: string;
  plan: Plan;
  settings: Record<string, unknown>;
  createdAt: Date;
}

export interface Wallet {
  id: string;
  companyId: string;
  name: string;
  description: string;
  totalDebt: number;
  recoveredAmount: number;
  status: "ACTIVE" | "PAUSED" | "CLOSED";
  aiConfig: AIConfig;
  billingRule: BillingRule;
}

// Debtor & Debt
export interface Address {
  street?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zipCode?: string;
}

export type DebtorStatus =
  | "ACTIVE"
  | "NEGOTIATING"
  | "AGREED"
  | "PAID"
  | "INACTIVE";

export type DebtStatus =
  | "OVERDUE"
  | "NEGOTIATING"
  | "AGREED"
  | "PAID"
  | "WRITTEN_OFF";

export interface Debt {
  id: string;
  debtorId: string;
  originalAmount: number;
  currentAmount: number;
  dueDate: Date;
  contractNumber?: string;
  product?: string;
  status: DebtStatus;
}

export interface Debtor {
  id: string;
  walletId: string;
  companyId: string;
  cpfCnpj: string;
  name: string;
  email?: string;
  phone?: string;
  address?: Address;
  debts: Debt[];
  status: DebtorStatus;
  aiContext?: string;
  tags: string[];
  customFields: Record<string, unknown>;
}

// System Events
export enum SystemEvent {
  BILLING_STEP_TRIGGERED = "billing.step.triggered",
  DEBTOR_REPLIED = "debtor.replied",
  NEGOTIATION_AGREED = "negotiation.agreed",
  NEGOTIATION_FAILED = "negotiation.failed",
  NEGOTIATION_ESCALATED = "negotiation.escalated",
  PROPOSAL_CREATED = "proposal.created",
  PAYMENT_LINK_REQUESTED = "payment.link.requested",
  IMPORT_COMPLETED = "import.completed",
  PAYMENT_RECEIVED = "payment.received",
  PAYMENT_FAILED = "payment.failed",
}
