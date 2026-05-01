"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type OtpSendResponse = {
  ok: boolean;
  method?: "sms" | "email";
  error?: string;
  warning?: string;
};

type OtpVerifyResponse = {
  ok: boolean;
  error?: string;
};

type OtpModalProps = {
  open: boolean;
  identifierLabel: string;
  onClose: () => void;
  onSendOtp: () => Promise<OtpSendResponse>;
  onVerifyOtp: (otp: string) => Promise<OtpVerifyResponse>;
};

const OTP_LENGTH = 6;
const OTP_EXPIRY_SECONDS = 5 * 60;
const RESEND_COOLDOWN_SECONDS = 60;

const [mounted, setMounted] = useState(false);

useEffect(() => {
  setMounted(true);
}, []);

export default function OtpModal({
  open,
  identifierLabel,
  onClose,
  onSendOtp,
  onVerifyOtp,
}: OtpModalProps) {
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "idle" | "error" | "success";
    message: string;
  }>({
    type: "idle",
    message: "",
  });
  const [expiresIn, setExpiresIn] = useState(OTP_EXPIRY_SECONDS);
  const [resendCooldown, setResendCooldown] = useState(RESEND_COOLDOWN_SECONDS);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const autoSendStartedRef = useRef(false);

  const otpValue = useMemo(() => digits.join(""), [digits]);

  useEffect(() => {
    if (!open) {
      autoSendStartedRef.current = false;
      return;
    }

    if (autoSendStartedRef.current) return;
    autoSendStartedRef.current = true;

    const rafId = window.requestAnimationFrame(() => {
      setDigits(Array(OTP_LENGTH).fill(""));
      setFeedback({ type: "idle", message: "" });
      setExpiresIn(OTP_EXPIRY_SECONDS);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
    });

    const init = async () => {
      setSending(true);
      const result = await onSendOtp();
      setSending(false);
      if (!result.ok) {
        setFeedback({
          type: "error",
          message: result.error || "Failed to send OTP",
        });
        return;
      }
      setFeedback({
        type: "success",
        message: `OTP sent successfully via ${result.method === "sms" ? "SMS" : "email"}.`,
      });
      inputRefs.current[0]?.focus();
    };

    void init();

    return () => window.cancelAnimationFrame(rafId);
  }, [open, onSendOtp]);

  useEffect(() => {
    if (!open) return;
    const t = window.setInterval(() => {
      setExpiresIn((s) => (s > 0 ? s - 1 : 0));
      setResendCooldown((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [open]);

  if (!open) return null;

  const formatTimer = (value: number) => {
    const mins = Math.floor(value / 60)
      .toString()
      .padStart(2, "0");
    const secs = (value % 60).toString().padStart(2, "0");
    return `${mins}:${secs}`;
  };

  const handleInput = (index: number, value: string) => {
    const onlyDigit = value.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[index] = onlyDigit;
    setDigits(next);

    if (onlyDigit && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, key: string) => {
    if (key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (text: string) => {
    const cleaned = text.replace(/\D/g, "").slice(0, OTP_LENGTH).split("");
    if (!cleaned.length) return;

    const next = Array(OTP_LENGTH).fill("");
    cleaned.forEach((d, i) => {
      next[i] = d;
    });
    setDigits(next);

    const nextIndex = Math.min(cleaned.length, OTP_LENGTH - 1);
    inputRefs.current[nextIndex]?.focus();
  };

  const submitVerify = async () => {
    if (otpValue.length < OTP_LENGTH || verifying || expiresIn === 0) return;

    setVerifying(true);
    const result = await onVerifyOtp(otpValue);
    setVerifying(false);

    if (!result.ok) {
      setFeedback({
        type: "error",
        message: result.error || "Invalid OTP. Try again.",
      });
      return;
    }

    setFeedback({
      type: "success",
      message: "OTP verified. Finalizing your booking...",
    });
  };

  const resendOtp = async () => {
    if (resendCooldown > 0 || sending) return;
    setSending(true);
    const result = await onSendOtp();
    setSending(false);

    if (!result.ok) {
      setFeedback({
        type: "error",
        message: result.error || "Could not resend OTP",
      });
      return;
    }

    setDigits(Array(OTP_LENGTH).fill(""));
    setExpiresIn(OTP_EXPIRY_SECONDS);
    setResendCooldown(RESEND_COOLDOWN_SECONDS);
    setFeedback({
      type: "success",
      message: `A new OTP has been sent via ${result.method === "sms" ? "SMS" : "email"}.`,
    });
    inputRefs.current[0]?.focus();
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl md:p-8">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-indigo-600">
              OTP verification
            </p>
            <h3 className="mt-1 text-2xl font-bold text-slate-900">
              Confirm your booking
            </h3>
            <p>
              We sent a 6-digit code to you email
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 hover:border-slate-300"
          >
            Close
          </button>
        </div>

        <div
          className={[
            "mb-4 rounded-xl border px-4 py-3 text-sm",
            feedback.type === "error"
              ? "border-red-200 bg-red-50 text-red-700"
              : feedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-slate-200 bg-slate-50 text-slate-600",
          ].join(" ")}
        >
          {sending
            ? "Sending OTP..."
            : feedback.message || "Enter the OTP to continue."}
        </div>

        <div className="mb-6 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm">
          <p className="font-medium text-slate-700">
            Code expires in{" "}
            <span className="text-amber-600">{formatTimer(expiresIn)}</span>
          </p>
          <button
            type="button"
            onClick={resendOtp}
            disabled={resendCooldown > 0 || sending}
            className="font-semibold text-indigo-700 disabled:cursor-not-allowed disabled:text-slate-400"
          >
            {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend OTP"}
          </button>
        </div>

        <div className="mb-6 grid grid-cols-6 gap-2 md:gap-3">
          {digits.map((digit, idx) => (
            <input
              key={idx}
              ref={(el) => {
                inputRefs.current[idx] = el;
              }}
              value={digit}
              inputMode="numeric"
              maxLength={1}
              onChange={(e) => handleInput(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e.key)}
              onPaste={(e) => {
                e.preventDefault();
                handlePaste(e.clipboardData.getData("text"));
              }}
              className="h-12 rounded-xl border border-slate-300 text-center text-xl font-semibold text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          ))}
        </div>

        <button
          type="button"
          onClick={submitVerify}
          disabled={
            otpValue.length < OTP_LENGTH || verifying || expiresIn === 0
          }
          className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {verifying ? "Verifying..." : "Verify and complete booking"}
        </button>
      </div>
    </div>
  );
}
