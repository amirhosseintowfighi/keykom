import "server-only";
import { randomBytes } from "node:crypto";

export interface StartResult { redirectUrl: string; authority: string }
export interface VerifyResult { ok: boolean; refId?: string; message?: string }
export interface PaymentProvider {
  id: "mock" | "zarinpal";
  label: string;
  isTest: boolean;
  start(input: { orderCode: string; amount: number; description: string; callbackUrl: string; mobile: string; email?: string | null }): Promise<StartResult>;
  verify(input: { amount: number; authority: string; status: string }): Promise<VerifyResult>;
}

const mock: PaymentProvider = {
  id: "mock",
  label: "درگاه آزمایشی (بدون پرداخت واقعی)",
  isTest: true,
  async start({ orderCode }) {
    const authority = `MOCK-${randomBytes(12).toString("hex")}`;
    return { authority, redirectUrl: `/payment/mock?order=${encodeURIComponent(orderCode)}&authority=${authority}` };
  },
  async verify({ status, authority }) {
    if (status === "OK" && authority.startsWith("MOCK-")) return { ok: true, refId: `TEST-${authority.slice(5, 15)}` };
    return { ok: false, message: "پرداخت آزمایشی لغو شد." };
  },
};

function zarinpal(): PaymentProvider | null {
  const merchant = process.env.ZARINPAL_MERCHANT_ID?.trim();
  if (!merchant) return null;
  const sandbox = process.env.ZARINPAL_SANDBOX !== "false";
  const host = sandbox ? "https://sandbox.zarinpal.com" : "https://payment.zarinpal.com";
  const post = async (path: string, body: object) => {
    const res = await fetch(`${host}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ merchant_id: merchant, ...body }),
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
    return (await res.json().catch(() => ({}))) as { data?: { code?: number; authority?: string; ref_id?: number }; errors?: unknown };
  };
  return {
    id: "zarinpal",
    label: sandbox ? "زرین‌پال (سندباکس آزمایشی)" : "زرین‌پال",
    isTest: sandbox,
    async start({ amount, description, callbackUrl, mobile, email }) {
      const r = await post("/pg/v4/payment/request.json", {
        amount, currency: "IRT", description, callback_url: callbackUrl,
        metadata: { mobile, ...(email ? { email } : {}) },
      });
      if (r.data?.code !== 100 || !r.data.authority) throw new Error("gateway_request_failed");
      return { authority: r.data.authority, redirectUrl: `${host}/pg/StartPay/${r.data.authority}` };
    },
    async verify({ amount, authority, status }) {
      if (status !== "OK") return { ok: false, message: "پرداخت توسط کاربر لغو شد یا ناموفق بود." };
      const r = await post("/pg/v4/payment/verify.json", { amount, currency: "IRT", authority });
      if (r.data?.code === 100 || r.data?.code === 101) return { ok: true, refId: String(r.data.ref_id ?? "") };
      return { ok: false, message: "تأیید پرداخت از سوی درگاه انجام نشد." };
    },
  };
}

/** Returns the configured provider, or null when no real/allowed gateway is set (checkout then stays closed). */
export function paymentProvider(): PaymentProvider | null {
  const choice = process.env.PAYMENT_PROVIDER || (process.env.NODE_ENV === "production" ? "" : "mock");
  if (choice === "zarinpal") return zarinpal();
  if (choice === "mock") {
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_MOCK_PAYMENT !== "true") return null;
    return mock;
  }
  return null;
}
