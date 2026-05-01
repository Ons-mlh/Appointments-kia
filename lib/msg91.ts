import axios from "axios";

type SmsSendResult = {
  ok: boolean;
  error?: string;
};

function formatMsg91Mobile(phone: string) {
  const digits = phone.replace(/\D/g, "");

  if (digits.length === 8) return `216${digits}`;
  if (digits.startsWith("00")) return digits.slice(2);
  return digits;
}

export async function sendSmsOtp(phone: string, otp: string): Promise<SmsSendResult> {
  if (!process.env.MSG91_API_KEY || !process.env.MSG91_TEMPLATE_ID) {
    return {
      ok: false,
      error: "MSG91_API_KEY and MSG91_TEMPLATE_ID must be set to send SMS OTPs.",
    };
  }

  const mobile = formatMsg91Mobile(phone);

  if (!/^\d{10,15}$/.test(mobile)) {
    return {
      ok: false,
      error: "Phone number must include a valid country code for SMS delivery.",
    };
  }

  try {
    await axios.post(
      "https://control.msg91.com/api/v5/flow/",
      {
        template_id: process.env.MSG91_TEMPLATE_ID,
        short_url: "0",
        recipients: [
          {
            mobiles: mobile,
            otp: otp,
          },
        ],
      },
      {
        headers: {
          authkey: process.env.MSG91_API_KEY,
          "Content-Type": "application/json",
        },
      }
    );

    return { ok: true };
  } catch (error) {
    const details = axios.isAxiosError(error)
      ? JSON.stringify(error.response?.data ?? error.message)
      : error instanceof Error
        ? error.message
        : "Unknown SMS provider error";

    console.error("SMS OTP failed:", details);
    return { ok: false, error: `SMS provider failed: ${details}` };
  }
}
