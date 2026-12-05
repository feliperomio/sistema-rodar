import { abacatePayProvider } from "@/lib/payments/abacatepay-provider";
import { getFallbackPaymentProvider, getPrimaryPaymentProvider } from "@/lib/payments/config";
import { stripeProvider } from "@/lib/payments/stripe-provider";
import type { CreateCheckoutParams, PaymentProvider, PaymentProviderCode } from "@/lib/payments/types";

const providers: Record<PaymentProviderCode, PaymentProvider> = {
  STRIPE: stripeProvider,
  ABACATEPAY: abacatePayProvider
};

export function getPaymentProvider(code = getPrimaryPaymentProvider()) {
  return providers[code];
}

export async function createCheckoutWithConfiguredProvider(params: CreateCheckoutParams) {
  const primary = getPrimaryPaymentProvider();
  const fallback = getFallbackPaymentProvider();

  try {
    return await providers[primary].createCheckout(params);
  } catch (error) {
    if (!fallback || fallback === primary) throw error;
    return providers[fallback].createCheckout(params);
  }
}

export async function createPortalWithConfiguredProvider(ctx: CreateCheckoutParams["ctx"]) {
  const provider = getPaymentProvider();
  if (!provider.createPortal) {
    throw new Error("O provedor de pagamento atual nao possui portal hospedado.");
  }
  return provider.createPortal(ctx);
}
