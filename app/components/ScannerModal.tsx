"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type ScannerResult = {
  matricule: string;
  vin: string;
};

type ScannerModalProps = {
  onClose: () => void;
  onResult: (result: ScannerResult) => void;
};

export default function ScannerModal({ onClose, onResult }: ScannerModalProps) {
  // ── All refs and state at the top ────────────────────────────────────────
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const successTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const portalElRef = useRef<HTMLDivElement | null>(null);

  const [mode, setMode] = useState<"camera" | "upload" | null>(null);
  const [loading, setLoading] = useState(false);
  const [scanStatus, setScanStatus] = useState<"idle" | "loading" | "success">("idle");
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [portalReady, setPortalReady] = useState(false);

  // ── Portal setup (client-only) ────────────────────────────────────────────
  useEffect(() => {
    const el = document.createElement("div");
    el.setAttribute("data-scanner-portal", "");
    document.body.appendChild(el);
    portalElRef.current = el;
    setPortalReady(true);

    return () => {
      if (el.parentNode) el.parentNode.removeChild(el);
    };
  }, []);

  // ── Cleanup on unmount ────────────────────────────────────────────────────
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (successTimerRef.current) window.clearTimeout(successTimerRef.current);
      stopCamera();
    };
  }, []);

  // ── Close on Escape key ───────────────────────────────────────────────────
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  // ── Camera helpers ────────────────────────────────────────────────────────
  const startCamera = async () => {
    setError(null);
    setSuccessMessage(null);
    setScanStatus("idle");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera access denied:", err);
      setError(
        "Camera access was denied. Please allow camera permissions and try again.",
      );
      setMode(null);
    }
  };

  const stopCamera = () => {
    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((track) => track.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
  };

  // ── OCR call (shared by capture + upload) ─────────────────────────────────
  const callOCR = async (base64: string) => {
    try {
      const url = `${location.origin}/api/ocr`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30_000);

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64 }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!res.ok) {
        const text = await res.text().catch(() => "(no body)");
        throw new Error(`OCR API returned ${res.status}: ${text}`);
      }

      const data = await res.json();
      if (!data.matricule || !data.vin)
        return {
          matricule: data.matricule || "",
          vin: data.vin || "",
        };

      return data as ScannerResult;
    } catch (err) {
      console.error("callOCR network/error:", err);
      throw err;
    }
  };

  const showSuccessThenReturn = (result: ScannerResult, message: string) => {
    if (!mountedRef.current) return;

    setLoading(false);
    setScanStatus("success");
    setSuccessMessage(message);
    stopCamera();

    if (successTimerRef.current) window.clearTimeout(successTimerRef.current);

    successTimerRef.current = window.setTimeout(() => {
      if (mountedRef.current) {
        onResult(result);
      }
    }, 900);
  };

  // ── Capture from camera ───────────────────────────────────────────────────
  const capture = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    setError(null);
    setSuccessMessage(null);
    setScanStatus("loading");
    setLoading(true);

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setLoading(false);
      return;
    }
    ctx.drawImage(video, 0, 0);
    const base64 = canvas.toDataURL("image/png");

    try {
      const result = await callOCR(base64);
      showSuccessThenReturn(
        {
        matricule: result.matricule || "",
        vin: result.vin || "",
        },
        "Document recognized successfully."
      );
    } catch (err) {
      console.error("OCR capture error:", err);
      if (mountedRef.current) {
        setScanStatus("idle");
        setError(
          "Could not extract vehicle data. Please try again or enter manually.",
        );
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  // ── Upload from file ──────────────────────────────────────────────────────
  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setSuccessMessage(null);
    setScanStatus("loading");
    setLoading(true);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64 = reader.result as string;
        if (!base64) throw new Error("Failed to read file");

        const result = await callOCR(base64);
        showSuccessThenReturn(
          {
          matricule: result.matricule || "",
          vin: result.vin || "",
          },
          "Document uploaded and recognized successfully."
        );
      } catch (err) {
        console.error("OCR upload error:", err);
        if (mountedRef.current) {
          setScanStatus("idle");
          setError(
            "Could not extract vehicle data from the image. Please try a clearer photo.",
          );
        }
      } finally {
        if (mountedRef.current) setLoading(false);        
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.onerror = () => {
      setError("Failed to read the selected file.");
      setLoading(false);
    };
    reader.readAsDataURL(file);
  };

  // ── Styles ────────────────────────────────────────────────────────────────
  const overlayStyle: React.CSSProperties = {
    position: "fixed",
    inset: 0,
    // NOTE: no backdropFilter here — it causes SSR hydration mismatch in Next.js
    background: "rgba(0, 0, 0, 0.88)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 9999,
  };

  const panelStyle: React.CSSProperties = {
    background: "#0f131d",
    border: "1px solid rgba(113, 113, 122, 0.3)",
    padding: "32px",
    borderRadius: "12px",
    width: "100%",
    maxWidth: "440px",
    margin: "0 16px",
    position: "relative",
    boxShadow: "0 20px 80px rgba(0, 0, 0, 0.6)",
  };

  const primaryBtnStyle = (disabled: boolean): React.CSSProperties => ({
    width: "100%",
    padding: "16px 20px",
    borderRadius: "8px",
    background: disabled
      ? "rgba(220, 38, 38, 0.4)"
      : "linear-gradient(135deg, #dc2626 0%, #991b1b 100%)",
    border: "none",
    color: "white",
    fontSize: "16px",
    fontWeight: "600",
    cursor: disabled ? "not-allowed" : "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    transition: "box-shadow 0.2s",
  });

  const secondaryBtnStyle = (disabled = false): React.CSSProperties => ({
    flex: 1,
    padding: "14px",
    borderRadius: "8px",
    background: "rgba(113, 113, 122, 0.1)",
    border: "1px solid rgba(113, 113, 122, 0.3)",
    color: "#a1a1a8",
    fontSize: "16px",
    fontWeight: "600",
    cursor: disabled ? "not-allowed" : "pointer",
    transition: "border-color 0.2s",
  });

  // ── Render ────────────────────────────────────────────────────────────────
  if (!portalReady || !portalElRef.current) return null;

  const modal = (
    <div
      style={overlayStyle}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Scan Carte Grise"
    >
      <div style={panelStyle} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "24px",
          }}
        >
          <h2
            style={{
              fontSize: "22px",
              fontWeight: "700",
              color: "#f4f4f5",
              margin: 0,
            }}
          >
            Scan Carte Grise
          </h2>
          <button
            onClick={onClose}
            aria-label="Close scanner"
            style={{
              background: "transparent",
              border: "none",
              color: "#a1a1a8",
              cursor: "pointer",
              fontSize: "20px",
              padding: "4px 8px",
              lineHeight: 1,
              borderRadius: "4px",
              transition: "color 0.2s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "#f4f4f5")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "#a1a1a8")}
          >
            ✕
          </button>
        </div>

        {/* Error banner */}
        {error && (
          <div
            style={{
              marginBottom: "16px",
              padding: "12px 16px",
              borderRadius: "8px",
              background: "rgba(220, 38, 38, 0.12)",
              border: "1px solid rgba(220, 38, 38, 0.35)",
              color: "#fca5a5",
              fontSize: "13px",
              lineHeight: 1.5,
            }}
          >
            {error}
          </div>
        )}

        {successMessage && (
          <div
            style={{
              marginBottom: "16px",
              padding: "12px 16px",
              borderRadius: "8px",
              background: "rgba(34, 197, 94, 0.12)",
              border: "1px solid rgba(34, 197, 94, 0.35)",
              color: "#bbf7d0",
              fontSize: "13px",
              lineHeight: 1.5,
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <span aria-hidden>✓</span>
            <span>{successMessage}</span>
          </div>
        )}

        {/* Mode selection */}
        {!mode && (
          <div
            style={{ display: "flex", flexDirection: "column", gap: "16px" }}
          >
            <p
              style={{
                fontSize: "14px",
                color: "#a1a1a8",
                margin: "0 0 4px 0",
              }}
            >
              Choose how to capture your vehicle registration:
            </p>

            <button
              onClick={() => {
                setMode("camera");
                startCamera();
              }}
              disabled={loading}
              style={primaryBtnStyle(loading)}
              onMouseEnter={(e) =>
                !loading &&
                (e.currentTarget.style.boxShadow =
                  "0 8px 24px rgba(220, 38, 38, 0.4)")
              }
              onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "none")}
            >
              Use Camera
            </button>

            {/* Hidden real file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUpload}
              disabled={loading}
              style={{ display: "none" }}
              aria-hidden="true"
            />
            {/* Visible trigger button — NOT inside a label, to avoid double-trigger */}
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
              style={secondaryBtnStyle(loading)}
              onMouseEnter={(e) =>
                !loading &&
                (e.currentTarget.style.borderColor = "rgba(113,113,122,0.6)")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.borderColor = "rgba(113,113,122,0.3)")
              }
            >
              Upload Image
            </button>

            {scanStatus === "loading" && (
              <div
                style={{
                  border: "1px solid rgba(113,113,122,0.25)",
                  background: "rgba(15, 19, 29, 0.9)",
                  borderRadius: "10px",
                  padding: "14px 16px",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                }}
              >
                <svg width="22" height="22" viewBox="0 0 50 50" aria-label="Processing document">
                  <circle
                    cx="25"
                    cy="25"
                    r="20"
                    stroke="#dc2626"
                    strokeWidth="5"
                    fill="none"
                    strokeLinecap="round"
                    strokeDasharray="31.4 31.4"
                  >
                    <animateTransform
                      attributeType="xml"
                      attributeName="transform"
                      type="rotate"
                      from="0 25 25"
                      to="360 25 25"
                      dur="0.9s"
                      repeatCount="indefinite"
                    />
                  </circle>
                </svg>
                <div>
                  <p style={{ margin: 0, color: "#f4f4f5", fontSize: "14px", fontWeight: 600 }}>
                    OCR in progress
                  </p>
                  <p style={{ margin: "2px 0 0", color: "#a1a1a8", fontSize: "12px" }}>
                    Reading the document and extracting the plate and VIN...
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Camera view */}
        {mode === "camera" && (
          <div
            style={{ display: "flex", flexDirection: "column", gap: "16px" }}
          >
            {/* Video container — fixed aspect ratio so layout doesn't jump */}
            <div
              style={{
                position: "relative",
                width: "100%",
                aspectRatio: "4/3",
                background: "#000",
                borderRadius: "8px",
                overflow: "hidden",
              }}
            >
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  display: "block",
                }}
              />

              {/* Loading overlay */}
              {loading && (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "12px",
                    background: "rgba(0,0,0,0.72)",
                  }}
                >
                  <svg
                    width="44"
                    height="44"
                    viewBox="0 0 50 50"
                    aria-label="Processing..."
                  >
                    <circle
                      cx="25"
                      cy="25"
                      r="20"
                      stroke="#dc2626"
                      strokeWidth="5"
                      fill="none"
                      strokeLinecap="round"
                      strokeDasharray="31.4 31.4"
                    >
                      <animateTransform
                        attributeType="xml"
                        attributeName="transform"
                        type="rotate"
                        from="0 25 25"
                        to="360 25 25"
                        dur="0.9s"
                        repeatCount="indefinite"
                      />
                    </circle>
                  </svg>
                  <span style={{ color: "#f4f4f5", fontSize: "13px" }}>
                    {scanStatus === "success" ? "Document recognized" : "Analysing image…"}
                  </span>
                </div>
              )}

              {/* Scan guide frame */}
              {!loading && (
                <div
                  style={{
                    position: "absolute",
                    inset: "15%",
                    border: "2px solid rgba(220,38,38,0.6)",
                    borderRadius: "6px",
                    pointerEvents: "none",
                  }}
                />
              )}
            </div>

            <p
              style={{
                fontSize: "12px",
                color: "#71717a",
                textAlign: "center",
                margin: 0,
              }}
            >
              Align the carte grise within the frame, then tap Capture
            </p>

            <div style={{ display: "flex", gap: "12px" }}>
              <button
                onClick={capture}
                disabled={loading}
                style={{ ...primaryBtnStyle(loading), flex: 1, width: "auto" }}
                onMouseEnter={(e) =>
                  !loading &&
                  (e.currentTarget.style.boxShadow =
                    "0 8px 24px rgba(220,38,38,0.4)")
                }
                onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "none")}
              >
                {loading ? "Processing…" : "Capture"}
              </button>
              <button
                onClick={() => {
                  setMode(null);
                  stopCamera();
                  setError(null);
                }}
                disabled={loading}
                style={secondaryBtnStyle(loading)}
                onMouseEnter={(e) =>
                  !loading &&
                  (e.currentTarget.style.borderColor = "rgba(113,113,122,0.6)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.borderColor = "rgba(113,113,122,0.3)")
                }
              >
                Back
              </button>
            </div>
          </div>
        )}

        {/* Hidden canvas for frame capture */}
        <canvas
          ref={canvasRef}
          style={{ display: "none" }}
          aria-hidden="true"
        />
      </div>
    </div>
  );

  return createPortal(modal, portalElRef.current);
}
