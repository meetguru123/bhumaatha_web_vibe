"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Leaf,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Eye,
  EyeOff,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Schemas ──────────────────────────────────────────────────────────────────

const emailSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const phoneSchema = z.object({
  phone: z
    .string()
    .min(10, "Enter a valid 10-digit mobile number")
    .max(10, "Enter a valid 10-digit mobile number")
    .regex(/^[6-9]\d{9}$/, "Enter a valid Indian mobile number"),
});

const otpSchema = z.object({
  otp: z
    .string()
    .length(6, "OTP must be 6 digits")
    .regex(/^\d{6}$/, "OTP must be 6 digits"),
});

type EmailFormData = z.infer<typeof emailSchema>;
type PhoneFormData = z.infer<typeof phoneSchema>;
type OtpFormData = z.infer<typeof otpSchema>;
type LoginTab = "email" | "phone";
type PhoneStep = "phone" | "otp";

const DEV_MODE = process.env.NEXT_PUBLIC_DEV_MODE === "true";

// ─── Component ────────────────────────────────────────────────────────────────

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [tab, setTab] = useState<LoginTab>("email");
  const [phoneStep, setPhoneStep] = useState<PhoneStep>("phone");
  const [phone, setPhone] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  const emailForm = useForm<EmailFormData>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "", password: "" },
  });

  const phoneForm = useForm<PhoneFormData>({
    resolver: zodResolver(phoneSchema),
    defaultValues: { phone: "" },
  });

  const otpForm = useForm<OtpFormData>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: "" },
  });

  // ── Email/Password Sign In ────────────────────────────────────────────────
  async function onEmailLogin(data: EmailFormData) {
    const { error } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    });

    if (error) {
      if (error.message.includes("Invalid login credentials")) {
        toast.error("Incorrect email or password.");
      } else if (error.message.includes("Email not confirmed")) {
        toast.error("Please confirm your email first, or disable email confirmation in Supabase settings.");
      } else {
        toast.error(error.message);
      }
      return;
    }

    toast.success("Welcome back!");
    router.push("/dashboard");
    router.refresh();
  }

  // ── Phone Step 1: Send OTP ────────────────────────────────────────────────
  async function onSendOtp(data: PhoneFormData) {
    const fullPhone = `+91${data.phone}`;
    setPhone(fullPhone);

    // Dev mode: skip actual SMS, just show OTP input with hint
    if (DEV_MODE) {
      setPhoneStep("otp");
      toast.success(`Dev mode: Enter 000000 to sign in`);
      startResendTimer();
      return;
    }

    const { error } = await supabase.auth.signInWithOtp({
      phone: fullPhone,
      options: { channel: "sms" },
    });

    if (error) {
      toast.error(error.message ?? "Failed to send OTP.");
      return;
    }

    setPhoneStep("otp");
    toast.success(`OTP sent to +91 ${data.phone}`);
    startResendTimer();
  }

  // ── Phone Step 2: Verify OTP ──────────────────────────────────────────────
  async function onVerifyOtp(data: OtpFormData) {
    // Dev bypass: 000000 routes through server API
    if (DEV_MODE && data.otp === "000000") {
      await devPhoneLogin();
      return;
    }

    const { error } = await supabase.auth.verifyOtp({
      phone,
      token: data.otp,
      type: "sms",
    });

    if (error) {
      toast.error(
        error.message.includes("Token has expired or is invalid")
          ? "Incorrect or expired OTP."
          : error.message
      );
      return;
    }

    toast.success("Signed in!");
    router.push("/dashboard");
    router.refresh();
  }

  // ── Dev Phone Login (000000 bypass) ──────────────────────────────────────
  async function devPhoneLogin() {
    const res = await fetch("/api/auth/dev-phone-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
    });

    const json = await res.json();

    if (!res.ok) {
      toast.error(json.error ?? "Dev login failed.");
      if (json.hint) toast.info(json.hint);
      return;
    }

    // If the API returns an access_token, set the session manually
    if (json.access_token) {
      await supabase.auth.setSession({
        access_token: json.access_token,
        refresh_token: json.refresh_token,
      });
      toast.success("Dev login successful!");
      router.push("/dashboard");
      router.refresh();
    } else if (json.redirect_url) {
      // Magic link redirect approach
      window.location.href = json.redirect_url;
    }
  }

  async function onResendOtp() {
    if (DEV_MODE) {
      toast.info("Dev mode: Enter 000000 to sign in");
      startResendTimer();
      return;
    }

    const { error } = await supabase.auth.signInWithOtp({
      phone,
      options: { channel: "sms" },
    });

    if (error) {
      toast.error("Could not resend OTP.");
      return;
    }

    otpForm.reset();
    toast.success("New OTP sent!");
    startResendTimer();
  }

  function startResendTimer() {
    setResendTimer(30);
    const interval = setInterval(() => {
      setResendTimer((t) => {
        if (t <= 1) { clearInterval(interval); return 0; }
        return t - 1;
      });
    }, 1000);
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Logo (mobile only) */}
      <div className="flex items-center gap-2 lg:hidden">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-700 text-white">
          <Leaf className="h-4 w-4" />
        </div>
        <span className="font-bold">Bhumaatha</span>
      </div>

      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">Admin Sign In</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Sign in to manage the Bhumaatha platform.
        </p>
      </div>

      {/* Tab switcher */}
      <div className="flex rounded-lg border bg-muted p-1 gap-1">
        <button
          onClick={() => setTab("email")}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-all",
            tab === "email"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Mail className="h-3.5 w-3.5" />
          Email & Password
        </button>
        <button
          onClick={() => { setTab("phone"); setPhoneStep("phone"); }}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-all",
            tab === "phone"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Phone className="h-3.5 w-3.5" />
          Phone OTP
        </button>
      </div>

      {/* ── Tab 1: Email + Password ──────────────────────────────────────── */}
      {tab === "email" && (
        <form onSubmit={emailForm.handleSubmit(onEmailLogin)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Email Address</Label>
            <div className="relative">
              <Mail className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                placeholder="admin@bhumaatha.com"
                className="pl-8"
                autoComplete="email"
                {...emailForm.register("email")}
              />
            </div>
            {emailForm.formState.errors.email && (
              <p className="text-xs text-destructive">
                {emailForm.formState.errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Lock className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                className="pl-8 pr-9"
                autoComplete="current-password"
                {...emailForm.register("password")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {emailForm.formState.errors.password && (
              <p className="text-xs text-destructive">
                {emailForm.formState.errors.password.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            className="w-full bg-green-700 hover:bg-green-800"
            disabled={emailForm.formState.isSubmitting}
          >
            {emailForm.formState.isSubmitting && (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            )}
            Sign In
          </Button>

          {/* Admin setup hint */}
          <div className="rounded-md bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
            <p className="font-semibold mb-0.5">First time? Create your admin account:</p>
            <p>
              Supabase Dashboard → Authentication → Users → Add User<br />
              Then disable email confirmation: Auth → Settings → uncheck{" "}
              <em>&quot;Enable email confirmations&quot;</em>
            </p>
          </div>
        </form>
      )}

      {/* ── Tab 2: Phone OTP ─────────────────────────────────────────────── */}
      {tab === "phone" && (
        <>
          {/* Dev mode banner */}
          {DEV_MODE && (
            <div className="rounded-md bg-blue-50 border border-blue-200 p-3 text-xs text-blue-800">
              <p className="font-semibold">Dev Mode Active</p>
              <p>Enter your phone number, then use <code className="font-mono font-bold">000000</code> as OTP to sign in instantly. MSG91 is not required.</p>
            </div>
          )}

          {/* Step 1: Phone number */}
          {phoneStep === "phone" && (
            <form onSubmit={phoneForm.handleSubmit(onSendOtp)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="phone">Mobile Number</Label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-sm text-muted-foreground">
                    🇮🇳 +91
                  </span>
                  <Input
                    id="phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="9876543210"
                    className="rounded-l-none"
                    {...phoneForm.register("phone")}
                  />
                </div>
                {phoneForm.formState.errors.phone && (
                  <p className="text-xs text-destructive">
                    {phoneForm.formState.errors.phone.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full bg-green-700 hover:bg-green-800"
                disabled={phoneForm.formState.isSubmitting}
              >
                {phoneForm.formState.isSubmitting && (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                )}
                <Phone className="h-4 w-4 mr-2" />
                {DEV_MODE ? "Continue (Dev Mode)" : "Send OTP"}
              </Button>
            </form>
          )}

          {/* Step 2: OTP entry */}
          {phoneStep === "otp" && (
            <form onSubmit={otpForm.handleSubmit(onVerifyOtp)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="otp">
                  One-Time Password
                  {DEV_MODE && (
                    <span className="ml-2 text-xs text-blue-600 font-normal">
                      (use 000000)
                    </span>
                  )}
                </Label>
                <Input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  className="text-center text-xl tracking-widest font-mono h-12"
                  {...otpForm.register("otp")}
                />
                {otpForm.formState.errors.otp && (
                  <p className="text-xs text-destructive">
                    {otpForm.formState.errors.otp.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full bg-green-700 hover:bg-green-800"
                disabled={otpForm.formState.isSubmitting}
              >
                {otpForm.formState.isSubmitting && (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                )}
                <ShieldCheck className="h-4 w-4 mr-2" />
                Verify & Sign In
              </Button>

              <div className="flex items-center justify-between text-sm">
                <button
                  type="button"
                  onClick={() => { setPhoneStep("phone"); otpForm.reset(); }}
                  className="text-muted-foreground hover:text-foreground"
                >
                  ← Change number
                </button>
                {resendTimer > 0 ? (
                  <span className="text-muted-foreground text-xs">
                    Resend in {resendTimer}s
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={onResendOtp}
                    className="text-green-700 hover:text-green-800 text-sm font-medium"
                  >
                    Resend OTP
                  </button>
                )}
              </div>
            </form>
          )}
        </>
      )}

      <p className="text-center text-xs text-muted-foreground">
        Bhumaatha Admin Panel · For authorised personnel only
      </p>
    </div>
  );
}
