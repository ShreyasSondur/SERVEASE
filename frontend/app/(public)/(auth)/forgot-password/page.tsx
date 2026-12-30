"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import api from "@/lib/api";

type Step = "email" | "otp" | "password" | "done";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState<string[]>(Array(6).fill(""));
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [attemptsRemaining, setAttemptsRemaining] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [loginUrl, setLoginUrl] = useState("/login");

  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const redirectParam = params.get("redirect");
    if (redirectParam) {
      setLoginUrl(`/login?redirect=${encodeURIComponent(redirectParam)}`);
    }
    const emailParam = params.get("email");
    if (emailParam) {
      setEmail(emailParam);
    }
  }, []);

  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfoMessage("");
    setLoading(true);

    try {
      const res = await api.post("/auth/forgot-password", { email: email.trim() });
      if (typeof res.data?.attempts_remaining === "number") {
        setAttemptsRemaining(res.data.attempts_remaining);
      }
      setInfoMessage(res.data?.message || `Verification code sent to ${email.trim()}.`);
      setOtp(Array(6).fill(""));
      setCooldown(60);
      setStep("otp");
      setTimeout(() => otpInputRefs.current[0]?.focus(), 50);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Unable to send verification code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || resending) return;
    setError("");
    setInfoMessage("");
    setResending(true);

    try {
      const res = await api.post("/auth/forgot-password", { email: email.trim() });
      if (typeof res.data?.attempts_remaining === "number") {
        setAttemptsRemaining(res.data.attempts_remaining);
      }
      setInfoMessage(res.data?.message || "A new verification code has been sent.");
      setOtp(Array(6).fill(""));
      setCooldown(60);
      otpInputRefs.current[0]?.focus();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to resend verification code.");
    } finally {
      setResending(false);
    }
  };

  const handleOtpChange = (value: string, index: number) => {
    if (value && !/^\d+$/.test(value)) return;

    const next = [...otp];
    next[index] = value.slice(-1);
    setOtp(next);
    setError("");

    if (value && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace" && otp[index] === "" && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").trim();
    if (/^\d{6}$/.test(pasted)) {
      setOtp(pasted.split(""));
      setError("");
      otpInputRefs.current[5]?.focus();
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfoMessage("");

    const fullOtp = otp.join("");
    if (fullOtp.length !== 6) {
      setError("Please enter the complete 6-digit verification code.");
      return;
    }

    setLoading(true);
    try {
      const res = await api.post("/auth/forgot-password/verify-otp", {
        email: email.trim(),
        otp: fullOtp,
      });
      setResetToken(res.data.reset_token);
      setInfoMessage("Code verified. Create your new password below.");
      setStep("password");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Invalid or expired verification code.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfoMessage("");

    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await api.post("/auth/forgot-password/reset", {
        reset_token: resetToken,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setStep("done");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to reset password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const stepIndex = step === "email" ? 1 : step === "otp" ? 2 : step === "password" ? 3 : 4;

  return (
    <div className="relative min-h-screen bg-[#111111] flex flex-col w-full font-sans">
      <Navbar />

      <main className="flex-grow flex items-center justify-center pt-28 pb-20 px-4 sm:px-6 relative z-10">
        <div className="w-full max-w-md bg-[#1a1a1a] rounded-2xl shadow-2xl p-6 sm:p-8 border border-[#2a2a2a]">
          {/* Step Progress Indicator */}
          {step !== "done" && (
            <div className="flex items-center justify-between mb-6 px-1">
              {[
                { num: 1, label: "Email" },
                { num: 2, label: "Verify OTP" },
                { num: 3, label: "Password" },
              ].map((item, idx) => (
                <div key={item.num} className="flex items-center flex-1 last:flex-none">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center border transition-colors ${
                        stepIndex > item.num
                          ? "bg-[#d4933a] border-[#d4933a] text-white"
                          : stepIndex === item.num
                            ? "bg-[#d4933a]/15 border-[#d4933a] text-[#d4933a]"
                            : "bg-[#1e1e1e] border-[#333] text-[#666]"
                      }`}
                    >
                      {stepIndex > item.num ? "✓" : item.num}
                    </div>
                    <span
                      className={`text-xs font-medium hidden sm:inline ${
                        stepIndex >= item.num ? "text-white" : "text-[#666]"
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                  {idx < 2 && (
                    <div
                      className={`flex-1 h-px mx-2 sm:mx-3 ${
                        stepIndex > item.num ? "bg-[#d4933a]" : "bg-[#2c2c2c]"
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Header Icon */}
          <div className="flex justify-center mb-5">
            <div className="w-14 h-14 rounded-full bg-[#d4933a]/10 border border-[#d4933a]/25 flex items-center justify-center text-[#d4933a]">
              {step === "done" ? (
                <CheckCircle2 className="w-7 h-7 text-green-500" strokeWidth={1.75} />
              ) : step === "otp" ? (
                <ShieldCheck className="w-7 h-7" strokeWidth={1.5} />
              ) : (
                <KeyRound className="w-7 h-7" strokeWidth={1.5} />
              )}
            </div>
          </div>

          {/* Step Heading */}
          <div className="text-center mb-6">
            <h1 className="text-2xl sm:text-[26px] font-semibold text-white mb-1.5 tracking-wide">
              {step === "email" && "Forgot Password"}
              {step === "otp" && "Enter Verification Code"}
              {step === "password" && "Set New Password"}
              {step === "done" && "Password Reset Complete"}
            </h1>
            <p className="text-[#888] text-sm leading-relaxed">
              {step === "email" && "Enter your registered email address to receive a 6-digit verification code."}
              {step === "otp" && (
                <>
                  We sent a 6-digit code to{" "}
                  <span className="text-[#d4933a] font-medium break-all">{email}</span>
                </>
              )}
              {step === "password" && "Choose a strong new password for your Serviz account."}
              {step === "done" && "Your password has been updated. You can now sign in with your new password."}
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 bg-red-500/10 border border-red-500/40 rounded-xl text-red-400 text-xs sm:text-sm flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {infoMessage && !error && step !== "done" && (
            <div className="mb-5 p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs sm:text-sm text-center">
              {infoMessage}
            </div>
          )}

          {/* STEP 1: Email */}
          {step === "email" && (
            <form className="flex flex-col gap-4" onSubmit={handleRequestOtp}>
              <div className="flex flex-col gap-1.5">
                <label className="text-white text-[13px] font-medium">Email address</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#666]" strokeWidth={2} />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your registered email"
                    className="w-full bg-[#1e1e1e] border border-[#333] focus:border-[#d4933a] focus:bg-[#222] text-white rounded-xl py-3 pl-11 pr-4 outline-none text-[14px] placeholder-[#666] transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full cursor-pointer bg-[#d4933a] hover:bg-[#c28532] disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-colors text-[14px] sm:text-[15px] shadow-lg mt-1 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Sending Code...
                  </>
                ) : (
                  "Send Verification Code"
                )}
              </button>

              <p className="text-center text-[#666] text-xs mt-1">
                For security, up to 5 reset attempts are allowed every 24 hours.
              </p>
            </form>
          )}

          {/* STEP 2: OTP */}
          {step === "otp" && (
            <form className="flex flex-col gap-5" onSubmit={handleVerifyOtp}>
              <div className="flex justify-between gap-2 sm:gap-2.5 my-1">
                {otp.map((digit, idx) => (
                  <input
                    key={idx}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={1}
                    value={digit}
                    disabled={loading}
                    ref={(el) => {
                      otpInputRefs.current[idx] = el;
                    }}
                    onChange={(e) => handleOtpChange(e.target.value, idx)}
                    onKeyDown={(e) => handleOtpKeyDown(e, idx)}
                    onPaste={idx === 0 ? handleOtpPaste : undefined}
                    className="w-11 h-13 sm:w-13 sm:h-15 bg-[#1e1e1e] border border-[#333] focus:border-[#d4933a] focus:bg-[#222] text-white rounded-xl text-center text-xl sm:text-2xl font-semibold outline-none transition-all select-all"
                  />
                ))}
              </div>

              <button
                type="submit"
                disabled={loading || otp.join("").length !== 6}
                className="w-full cursor-pointer bg-[#d4933a] hover:bg-[#c28532] disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-colors text-[14px] sm:text-[15px] shadow-lg flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  "Verify Code"
                )}
              </button>

              <div className="flex flex-col items-center gap-2 pt-1">
                {cooldown > 0 ? (
                  <p className="text-[#777] text-xs">
                    Didn&apos;t receive the code? Resend in <span className="text-white font-medium">{cooldown}s</span>
                  </p>
                ) : (
                  <button
                    type="button"
                    disabled={resending}
                    onClick={handleResendOtp}
                    className="text-[#d4933a] hover:text-[#c28532] text-xs font-medium hover:underline cursor-pointer flex items-center gap-1.5"
                  >
                    {resending ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        Resending...
                      </>
                    ) : (
                      "Resend Code"
                    )}
                  </button>
                )}

                {attemptsRemaining !== null && (
                  <p className="text-[#666] text-[11px]">
                    {attemptsRemaining} reset request{attemptsRemaining === 1 ? "" : "s"} remaining in 24h
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setInfoMessage("");
                    setOtp(Array(6).fill(""));
                    setStep("email");
                  }}
                  className="text-[#888] hover:text-white text-xs transition-colors cursor-pointer mt-1"
                >
                  Use a different email
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: New Password & Confirm Password */}
          {step === "password" && (
            <form className="flex flex-col gap-4" onSubmit={handleResetPassword}>
              <div className="flex flex-col gap-1.5">
                <label className="text-white text-[13px] font-medium">New Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#666]" strokeWidth={2} />
                  <input
                    type={showNewPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full bg-[#1e1e1e] border border-[#333] focus:border-[#d4933a] focus:bg-[#222] text-white rounded-xl py-3 pl-11 pr-11 outline-none text-[14px] placeholder-[#666] transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#666] hover:text-white transition-colors cursor-pointer"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-white text-[13px] font-medium">Confirm New Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#666]" strokeWidth={2} />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    className="w-full bg-[#1e1e1e] border border-[#333] focus:border-[#d4933a] focus:bg-[#222] text-white rounded-xl py-3 pl-11 pr-11 outline-none text-[14px] placeholder-[#666] transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#666] hover:text-white transition-colors cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full cursor-pointer bg-[#d4933a] hover:bg-[#c28532] disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-colors text-[14px] sm:text-[15px] shadow-lg mt-1 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Updating Password...
                  </>
                ) : (
                  "Reset Password"
                )}
              </button>
            </form>
          )}

          {/* STEP 4: Done */}
          {step === "done" && (
            <div className="flex flex-col gap-4 mt-2">
              <Link
                href={loginUrl}
                className="w-full text-center bg-[#d4933a] hover:bg-[#c28532] text-white font-semibold py-3 rounded-xl transition-colors text-[14px] sm:text-[15px] shadow-lg"
              >
                Back to Login
              </Link>
            </div>
          )}

          {/* Back to Login Footer Link */}
          {step !== "done" && (
            <div className="text-center mt-6 pt-4 border-t border-[#2a2a2a]">
              <Link
                href={loginUrl}
                className="inline-flex items-center gap-1.5 text-[#888] hover:text-white text-xs sm:text-[13px] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Login
              </Link>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
