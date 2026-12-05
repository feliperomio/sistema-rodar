import type { Company, Membership, PlanCode, SubscriptionStatus } from "@prisma/client";

export type PaymentProviderCode = "STRIPE" | "ABACATEPAY";
export type CheckoutPaymentMethod = "card" | "boleto" | "pix";

export type BillingTenant = {
  userId: string;
  companyId: string;
  role: Membership["role"];
  company: Company;
};

export type CreateCheckoutParams = {
  ctx: BillingTenant;
  planCode: PlanCode;
  paymentMethod?: CheckoutPaymentMethod;
};

export type CheckoutResult = {
  provider: PaymentProviderCode;
  url: string;
  checkoutId?: string;
};

export type PortalResult = {
  provider: PaymentProviderCode;
  url: string;
};

export type NormalizedSubscriptionUpdate = {
  provider: PaymentProviderCode;
  companyId?: string;
  customerId?: string;
  subscriptionId?: string;
  checkoutId?: string;
  productId?: string;
  planCode?: PlanCode | null;
  status: SubscriptionStatus;
  providerStatus?: string;
  currentPeriodEnd?: Date | null;
  cancelAtPeriodEnd?: boolean;
  lastPaymentAt?: Date | null;
};

export type PaymentProvider = {
  code: PaymentProviderCode;
  createCheckout(params: CreateCheckoutParams): Promise<CheckoutResult>;
  createPortal?(ctx: BillingTenant): Promise<PortalResult>;
};
