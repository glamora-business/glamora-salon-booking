/** Everything the browser needs to open Razorpay Checkout for one booking. */
export type PaymentSession = {
  appointmentId: string;
  orderId: string;
  amountPaise: number;
  keyId: string;
  businessName: string;
  description: string;
  prefill: { name?: string; email?: string; contact?: string };
};
