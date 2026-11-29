import { useState } from 'react';
import type { ConfirmationResult } from 'firebase/auth';
import type { CityName, NavScreen, UserProfile, UserRole } from '../types/civic';
import { STITCH_ASSETS } from '../data/civicData';
import { CivicImage } from '../components/CivicImage';
import { Icon } from '../components/Icon';
import { auth } from '../firebase';
import { safeJsonFetch, staticLoginUser, staticRegisterUser } from '../utils/apiClient';
import {
  sendFirebasePasswordReset,
  sendFirebasePhoneOtp,
  verifyFirebasePhoneOtp,
} from '../utils/firebaseCivic';

interface OnboardingScreenProps {
  ward: string;
  isAuthenticated?: boolean;
  onNavigate: (screen: NavScreen) => void;
}

export function OnboardingScreen({
  ward,
  isAuthenticated = false,
  onNavigate,
}: OnboardingScreenProps) {
  return (
    <div className="flex flex-col w-full max-w-3xl mx-auto space-y-5 pb-6">
      {/* Top Welcome Card with Connected City Visual */}
      <section className="relative w-full rounded-2xl bg-[#ffffff] p-4 @2xl:p-5 shadow-sm border border-[#eeeef0] overflow-hidden flex flex-col gap-4">
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-[#dae2ff]/35 blur-2xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-10 w-40 h-40 rounded-full bg-[#ffdbcb]/25 blur-xl pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#dae2ff] text-[#001847]">
            <Icon name="verified" filled className="text-[16px]" />
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Sector 4 Official Hub
            </span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eeeef0] text-[#434652]">
            <Icon name="hub" className="text-[15px] text-[#004c25]" />
            <span className="text-[11px] font-bold">Live Dispatch</span>
          </div>
        </div>

        <div className="relative z-10 flex flex-col gap-1.5">
          <h1 className="text-[24px] @2xl:text-[26px] font-bold text-[#1a1c1e] tracking-tight">
            Welcome to Our City
          </h1>
          <p className="text-[14px] text-[#434652] leading-relaxed">
            Empowering residents of {ward} to report municipal issues, track complaints, and keep
            our streets safe.
          </p>
        </div>

        {/* Smart City Graphic Illustration Card */}
        <div className="relative z-10 w-full h-44 @2xl:h-52 rounded-2xl overflow-hidden bg-[#003b95] flex flex-col justify-end p-3.5 @2xl:p-4 text-white shadow-inner">
          <CivicImage
            src={STITCH_ASSETS.smartCityIllustration}
            alt="Stylized modern 3D illustration of an interconnected smart city"
            className="absolute inset-0 w-full h-full object-cover mix-blend-overlay opacity-55"
            fallbackIcon="location_city"
          />
          <div className="relative z-20 flex items-center justify-between gap-2 flex-wrap w-full bg-[#2f3133]/85 backdrop-blur-md rounded-xl p-2.5 @2xl:p-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#b2c5ff]/20 flex items-center justify-center text-[#dae2ff] shrink-0">
                <Icon name="hub" className="text-[18px]" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[12px] font-bold text-[#f0f0f3] truncate">
                  Digital Twin Network
                </span>
                <span className="text-[11px] text-[#c4c6d4] truncate">
                  Connected to 18 municipal nodes
                </span>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#004c25] text-[#62c07f] text-[11px] font-bold shrink-0">
              Active
            </span>
          </div>
        </div>
      </section>

      {/* Citizen Superpowers Grid */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-bold text-[#003b95] uppercase tracking-wider">
            Citizen Superpowers
          </span>
          <span className="text-[11px] font-bold text-[#434652]">Civic OS v3.2</span>
        </div>

        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-3">
          <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[#ffffff] shadow-sm border border-[#eeeef0]">
            <div className="w-11 h-11 rounded-xl bg-[#dae2ff]/70 text-[#003b95] flex items-center justify-center shrink-0">
              <Icon name="photo_camera_front" className="text-[24px]" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[16px] font-semibold text-[#1a1c1e]">Photo Issue Triage</span>
              <span className="text-[12px] text-[#434652] mt-0.5 leading-snug">
                Attach a photo when reporting to auto-suggest category, severity, and ward routing.
              </span>
            </div>
          </div>

          <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[#ffffff] shadow-sm border border-[#eeeef0]">
            <div className="w-11 h-11 rounded-xl bg-[#ffdbcb] text-[#994614] flex items-center justify-center shrink-0">
              <Icon name="radar" className="text-[24px]" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[16px] font-semibold text-[#1a1c1e]">Live Municipal Radar</span>
              <span className="text-[12px] text-[#434652] mt-0.5 leading-snug">
                Track complaint resolution lifecycle live across dynamic municipal zones.
              </span>
            </div>
          </div>

          <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[#ffffff] shadow-sm border border-[#eeeef0]">
            <div className="w-11 h-11 rounded-xl bg-[#97f7b1] text-[#004c25] flex items-center justify-center shrink-0">
              <Icon name="verified_user" className="text-[24px]" />
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[16px] font-semibold text-[#1a1c1e]">Citizen ID #4092</span>
                <span className="bg-[#7cda96]/40 text-[#00210d] px-2 py-0.5 rounded text-[11px] font-bold">
                  Verified
                </span>
              </div>
              <span className="text-[12px] text-[#434652] mt-0.5 leading-snug">
                Seamless cryptographic verification with Sector 4 electoral registry.
              </span>
            </div>
          </div>

          <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[#ffffff] shadow-sm border border-[#eeeef0]">
            <div className="w-11 h-11 rounded-xl bg-[#e8e8ea] text-[#002768] flex items-center justify-center shrink-0">
              <Icon name="fact_check" className="text-[24px]" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[16px] font-semibold text-[#1a1c1e]">
                1,420 Issues Resolved
              </span>
              <span className="text-[12px] text-[#434652] mt-0.5 leading-snug">
                Join over 8,400 active neighbors who reported and closed municipal tickets this year.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Geofence & Service Coverage Box */}
      <section className="w-full rounded-2xl bg-[#eeeef0] p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Icon name="near_me" className="text-[20px] text-[#003b95]" />
          <h2 className="text-[18px] font-semibold text-[#1a1c1e]">Active Geo-Fence Guard</h2>
        </div>
        <p className="text-[12px] text-[#434652] leading-relaxed">
          Default reporting radius covers <span className="font-semibold text-[#1a1c1e]">5 kilometers</span>{' '}
          around your location ({ward} jurisdiction). Rapid response teams are dispatched
          automatically.
        </p>

        <div className="relative w-full h-28 rounded-xl overflow-hidden bg-[#dae2ff]">
          <CivicImage
            src={STITCH_ASSETS.miniMapSector4}
            alt="City Center Sector 4 Perimeter Map"
            className="w-full h-full object-cover"
            fallbackIcon="my_location"
          />
          <div className="absolute inset-0 bg-[#002768]/20 flex items-center justify-center">
            <div className="px-3.5 py-1.5 rounded-full bg-[#ffffff]/92 backdrop-blur-md shadow-sm flex items-center gap-1.5 text-[#003b95]">
              <Icon name="my_location" className="text-[15px]" />
              <span className="text-[11px] font-bold">Sector 4 Perimeter: Operational</span>
            </div>
          </div>
        </div>
      </section>

      {/* Entry CTAs */}
      <div className="flex flex-col items-center gap-2.5 pt-1">
        {isAuthenticated ? (
          <>
            <button
              type="button"
              onClick={() => onNavigate('feed')}
              className="w-full h-12 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[14px] font-semibold flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(0,59,149,0.25)] active:scale-[0.98] transition-all cursor-pointer"
            >
              <span>Open Citizen Feed</span>
              <Icon name="arrow_forward" className="text-[20px]" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('live-map')}
              className="w-full h-12 rounded-full bg-[#ffffff] hover:bg-[#eeeef0] text-[#003b95] text-[14px] font-semibold flex items-center justify-center gap-2 shadow-sm border border-[#e2e2e5] active:scale-[0.98] transition-all cursor-pointer"
            >
              <Icon name="map" className="text-[20px]" />
              <span>Explore Incident Map</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="w-full h-12 rounded-full bg-[#003b95] hover:bg-[#002768] text-white text-[14px] font-semibold flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(0,59,149,0.25)] active:scale-[0.98] transition-all cursor-pointer"
            >
              <Icon name="login" className="text-[20px]" />
              <span>Please Login</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('sos-dispatcher')}
              className="w-full h-12 rounded-full bg-[#ba1a1a] hover:bg-[#93000a] text-white text-[14px] font-semibold flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all cursor-pointer"
            >
              <Icon name="shield_person" className="text-[20px]" />
              <span>Report Anonymously (No Login)</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="w-full h-12 rounded-full bg-[#ffffff] hover:bg-[#eeeef0] text-[#003b95] text-[14px] font-semibold flex items-center justify-center gap-2 shadow-sm border border-[#e2e2e5] active:scale-[0.98] transition-all cursor-pointer"
            >
              <Icon name="person_add" className="text-[20px]" />
              <span>Create Free Account</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}

interface AuthUserPayload {
  name: string;
  email: string;
  role: UserRole;
  city: CityName;
  ward: string;
  citizenId: string;
}

interface LoginScreenProps {
  onNavigate: (screen: NavScreen) => void;
  onAuthSuccess: (user: AuthUserPayload, token: string) => void;
  onGoogleSignIn: () => Promise<UserRole | null>;
  onShowToast: (msg: string) => void;
}

export function LoginScreen({
  onNavigate,
  onAuthSuccess,
  onGoogleSignIn,
  onShowToast,
}: LoginScreenProps) {
  const [loginTab, setLoginTab] = useState<'citizen' | 'admin'>('citizen');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpMode, setOtpMode] = useState(false);
  const [mobileInput, setMobileInput] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpConfirmation, setOtpConfirmation] = useState<ConfirmationResult | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [resettingPwd, setResettingPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSendMobileOtp = async () => {
    setErrorMsg(null);
    if (!mobileInput.trim()) {
      setErrorMsg('Enter your 10-digit mobile number (e.g. 9876543210 or +919876543210).');
      return;
    }
    setSendingOtp(true);
    try {
      const confirmation = await sendFirebasePhoneOtp(mobileInput, 'login-recaptcha-container');
      setOtpConfirmation(confirmation);
      onShowToast('Firebase OTP sent to your mobile number.');
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Unable to send OTP via Firebase Phone Auth.';
      setErrorMsg(
        msg.includes('operation-not-allowed') || msg.includes('billing-not-enabled')
          ? 'Firebase Phone Auth needs SMS / test numbers enabled in Firebase Console. You can sign in using Email & Password or Google below.'
          : msg
      );
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyMobileOtp = async () => {
    setErrorMsg(null);
    if (!otpConfirmation) {
      setErrorMsg('Tap Send OTP first to receive a verification code.');
      return;
    }
    setSubmitting(true);
    try {
      const { profile } = await verifyFirebasePhoneOtp(
        otpConfirmation,
        otpCode,
        'Mumbai',
        'Sector 4, City Center'
      );
      onAuthSuccess(
        {
          name: profile.name,
          email: '',
          role: profile.role,
          city: profile.city,
          ward: profile.ward,
          citizenId: profile.citizenId,
        },
        `firebase-phone-${profile.uid}`
      );
      onShowToast(`Signed in via Mobile OTP (${profile.citizenId}).`);
      onNavigate('feed');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid OTP code. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setResettingPwd(true);
    try {
      await sendFirebasePasswordReset(email);
      onShowToast(`Password reset email sent to ${email.trim()}.`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Could not send password reset email.';
      setErrorMsg(msg);
    } finally {
      setResettingPwd(false);
    }
  };

  const handleSubmit = async () => {
    if (otpMode) {
      await handleVerifyMobileOtp();
      return;
    }

    setErrorMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('Please enter your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const resp = await safeJsonFetch<{ user?: AuthUserPayload; token?: string }>(
        '/api/auth/login',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email.trim(),
            password,
          }),
        }
      );

      let signedInUser = resp.data?.user;
      let signedInToken = resp.data?.token;

      if (resp.staticFallback) {
        const localRes = staticLoginUser(email, password);
        if (localRes.error || !localRes.user || !localRes.token) {
          setErrorMsg(localRes.error || 'Unable to sign in. Please check your credentials.');
          return;
        }
        signedInUser = localRes.user;
        signedInToken = localRes.token;
      } else if (!resp.ok || !signedInUser || !signedInToken) {
        setErrorMsg(resp.error || 'Unable to sign in. Please check your credentials.');
        return;
      }

      onAuthSuccess(signedInUser, signedInToken);
      if (loginTab === 'admin' && signedInUser.role !== 'admin') {
        onShowToast('Signed in as Citizen. Admin console requires an Admin Officer account.');
      } else {
        onShowToast(`Signed in as ${signedInUser.name} (${signedInUser.citizenId}).`);
      }
      onNavigate('feed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col w-full max-w-md mx-auto space-y-5 pb-6">
      <div id="login-recaptcha-container" className="hidden" />
      <div className="flex flex-col items-center text-center">
        <div className="relative mb-3">
          <div className="w-16 h-16 rounded-full bg-[#dae2ff] flex items-center justify-center shadow-md">
            <Icon name="local_police" filled className="text-[#002768] text-[34px]" />
          </div>
          <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#97f7b1] flex items-center justify-center shadow-sm">
            <Icon name="verified" filled className="text-[#003317] text-[14px]" />
          </div>
        </div>
        <h1 className="text-[24px] font-bold text-[#1a1c1e] tracking-tight">
          Sign In to Our City
        </h1>
        <p className="text-[13.5px] text-[#434652] max-w-[300px] mt-1">
          Simple citizen &amp; admin access · Redirects straight to your city feed
        </p>
      </div>

      {/* Citizen vs Admin Sign-In Tabs */}
      <div className="grid grid-cols-2 p-1 bg-[#e8e8ea] rounded-full">
        <button
          type="button"
          onClick={() => {
            setLoginTab('citizen');
            setErrorMsg(null);
          }}
          className={`py-2 rounded-full text-[12px] font-semibold transition-all cursor-pointer ${
            loginTab === 'citizen'
              ? 'bg-[#ffffff] text-[#003b95] shadow-xs'
              : 'text-[#434652] hover:text-[#1a1c1e]'
          }`}
        >
          Citizen Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setLoginTab('admin');
            setEmail('');
            setPassword('');
            setOtpMode(false);
            setErrorMsg(null);
          }}
          className={`py-2 rounded-full text-[12px] font-semibold transition-all cursor-pointer ${
            loginTab === 'admin'
              ? 'bg-[#ffffff] text-[#002768] shadow-xs'
              : 'text-[#434652] hover:text-[#1a1c1e]'
          }`}
        >
          Admin Login
        </button>
      </div>

      {loginTab === 'admin' && (
        <div className="bg-[#dae2ff]/45 border border-[#b2c5ff] rounded-2xl p-3.5 text-[12px] text-[#002768] space-y-1">
          <p className="font-bold flex items-center gap-1.5">
            <Icon name="admin_panel_settings" className="text-[16px]" />
            <span>Authorized Admin Access</span>
          </p>
          <p className="leading-relaxed">
            Use <strong>Continue with Google</strong> with your admin account
            (<strong>data.debuggers005@gmail.com</strong>), or sign in with your Officer credentials.
          </p>
        </div>
      )}

      <div className="bg-[#ffffff] rounded-2xl p-5 shadow-sm border border-[#eeeef0] flex flex-col gap-4">
        {!otpMode ? (
          <>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="login-email"
                className="text-[12px] font-semibold text-[#1a1c1e]"
              >
                Email Address
              </label>
              <div className="relative flex items-center">
                <Icon name="mail" className="absolute left-4 text-[#434652] text-[20px]" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-11 pl-11 pr-4 bg-[#f3f3f6] rounded-full text-[14px] text-[#1a1c1e] focus:outline-none focus:bg-[#eeeef0]"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="text-[12px] font-semibold text-[#1a1c1e]"
                >
                  Password
                </label>
                <button
                  type="button"
                  disabled={resettingPwd}
                  onClick={() => void handleForgotPassword()}
                  className="text-[11.5px] font-semibold text-[#003b95] hover:underline cursor-pointer disabled:opacity-60"
                >
                  {resettingPwd ? 'Sending reset...' : 'Forgot Password?'}
                </button>
              </div>
              <div className="relative flex items-center">
                <Icon name="lock" className="absolute left-4 text-[#434652] text-[20px]" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={`w-full h-11 pl-11 pr-12 bg-[#f3f3f6] rounded-full text-[14px] text-[#1a1c1e] focus:outline-none focus:bg-[#eeeef0] ${
                    showPassword ? '' : 'tracking-widest'
                  }`}
                />
                <button
                  type="button"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-1.5 w-9 h-9 rounded-full flex items-center justify-center text-[#434652] hover:text-[#1a1c1e] cursor-pointer"
                >
                  <Icon
                    name={showPassword ? 'visibility_off' : 'visibility'}
                    className="text-[20px]"
                  />
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="login-mobile-otp"
                className="text-[12px] font-semibold text-[#1a1c1e] flex items-center justify-between"
              >
                <span>Mobile Number (Firebase OTP)</span>
                <span className="text-[11px] font-normal text-[#747783]">Optional method</span>
              </label>
              <div className="relative flex items-center gap-2">
                <div className="relative flex-1 flex items-center">
                  <Icon name="smartphone" className="absolute left-4 text-[#434652] text-[20px]" />
                  <input
                    id="login-mobile-otp"
                    type="tel"
                    value={mobileInput}
                    onChange={(e) => setMobileInput(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full h-11 pl-11 pr-4 bg-[#f3f3f6] rounded-full text-[14px] text-[#1a1c1e] focus:outline-none focus:bg-[#eeeef0]"
                  />
                </div>
                <button
                  type="button"
                  disabled={sendingOtp}
                  onClick={() => void handleSendMobileOtp()}
                  className="h-11 px-4 rounded-full bg-[#dae2ff] hover:bg-[#b2c5ff] text-[#002768] text-[12px] font-semibold shrink-0 cursor-pointer disabled:opacity-60"
                >
                  {sendingOtp ? 'Sending...' : otpConfirmation ? 'Resend OTP' : 'Send OTP'}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="login-otp"
                className="text-[12px] font-semibold text-[#1a1c1e] flex items-center justify-between"
              >
                <span>Enter 6-Digit OTP</span>
                {otpConfirmation && (
                  <span className="text-[11px] font-semibold text-[#004c25]">Code Sent</span>
                )}
              </label>
              <div className="relative flex items-center">
                <Icon name="pin" className="absolute left-4 text-[#434652] text-[20px]" />
                <input
                  id="login-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit OTP"
                  className="w-full h-11 pl-11 pr-4 bg-[#f3f3f6] rounded-full text-[14px] font-mono tracking-widest text-[#1a1c1e] focus:outline-none"
                />
              </div>
            </div>
          </>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl bg-[#ffdad6] text-[#93000a] px-3.5 py-2.5 text-[12px] font-medium flex items-start gap-2"
          >
            <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="button"
          disabled={submitting}
          onClick={() => void handleSubmit()}
          className="w-full h-12 bg-[#003b95] hover:bg-[#002768] disabled:opacity-60 active:scale-[0.98] transition-all rounded-full flex items-center justify-center gap-2 text-white shadow-md text-[14px] font-semibold cursor-pointer"
        >
          <span>
            {submitting
              ? 'Signing In...'
              : otpMode
                ? 'Verify OTP & Sign In'
                : 'Sign In'}
          </span>
          <Icon name="arrow_forward" className="text-[20px]" />
        </button>

        <button
          type="button"
          onClick={() => {
            void onGoogleSignIn().then((signedRole) => {
              if (auth.currentUser && signedRole) {
                onNavigate('feed');
              }
            });
          }}
          className="w-full h-11 bg-[#ffffff] hover:bg-[#f3f3f6] border border-[#e2e2e5] rounded-full flex items-center justify-center gap-2 text-[#1a1c1e] text-[13px] font-semibold cursor-pointer"
        >
          <Icon name="cloud_sync" className="text-[18px] text-[#003b95]" />
          <span>Continue with Google</span>
        </button>

        <div className="flex items-center justify-between text-[12px] pt-1">
          <button
            type="button"
            onClick={() => {
              setOtpMode((prev) => !prev);
              setErrorMsg(null);
            }}
            className="text-[#994614] font-bold hover:underline cursor-pointer"
          >
            {otpMode ? 'Use Email & Password' : 'Sign in with Mobile OTP'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="text-[#003b95] font-semibold hover:underline cursor-pointer"
          >
            Create New Account
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onNavigate('sos-dispatcher')}
        className="w-full py-3 rounded-2xl bg-[#ffdad6]/55 hover:bg-[#ffdad6] text-[#93000a] text-[13px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        <Icon name="shield_person" className="text-[18px]" />
        <span>Or Report Anonymously without Logging In</span>
      </button>
    </div>
  );
}

interface RegisterScreenProps {
  onNavigate: (screen: NavScreen) => void;
  onAuthSuccess: (user: AuthUserPayload, token: string) => void;
  onGoogleSignIn: () => Promise<UserRole | null>;
  onShowToast: (msg: string) => void;
}

const WARD_CHOICES: Array<{ value: string; label: string; city: CityName; ward: string }> = [
  {
    value: 'mumbai-ward-a',
    label: 'Mumbai · Ward A (Colaba / Fort / Marine Lines)',
    city: 'Mumbai',
    ward: 'Ward A, Colaba',
  },
  {
    value: 'mumbai-ward-d',
    label: 'Mumbai · Ward D (Malabar Hill / Grant Road)',
    city: 'Mumbai',
    ward: 'Ward D, Grant Road',
  },
  {
    value: 'mumbai-ward-k',
    label: 'Mumbai · Ward K-West (Andheri West / Juhu)',
    city: 'Mumbai',
    ward: 'Ward K-West, Andheri',
  },
  {
    value: 'pune-ward-04',
    label: 'Pune · Ward 04 (Shivajinagar / Model Colony)',
    city: 'Pune',
    ward: 'Ward 04, Shivajinagar',
  },
  {
    value: 'delhi-ndmc-01',
    label: 'New Delhi · NDMC Zone 1 (Connaught Place)',
    city: 'New Delhi',
    ward: 'NDMC Zone 1',
  },
  {
    value: 'bengaluru-bbmp-east',
    label: 'Bengaluru · BBMP East (Indiranagar / Halasuru)',
    city: 'Bengaluru',
    ward: 'BBMP East, Indiranagar',
  },
];

export function RegisterScreen({
  onNavigate,
  onAuthSuccess,
  onGoogleSignIn,
  onShowToast,
}: RegisterScreenProps) {
  const [role, setRole] = useState<UserRole>('citizen');
  const [fullName, setFullName] = useState('');
  const [mobilePhone, setMobilePhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpConfirmation, setOtpConfirmation] = useState<ConfirmationResult | null>(null);
  const [otpVerified, setOtpVerified] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [staffToken, setStaffToken] = useState('');
  const [email, setEmail] = useState('');
  const [wardChoice, setWardChoice] = useState('mumbai-ward-a');
  const [password, setPassword] = useState('SecurePass@2026');
  const [showPassword, setShowPassword] = useState(false);
  const [charterAgree, setCharterAgree] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const strengthLevel =
    password.length >= 10 ? 'Strong' : password.length >= 6 ? 'Medium' : 'Weak';

  const handleSendRegisterOtp = async () => {
    setErrorMsg(null);
    if (!mobilePhone.trim()) {
      setErrorMsg('Enter your 10-digit mobile number to send an OTP.');
      return;
    }
    setSendingOtp(true);
    try {
      const confirmation = await sendFirebasePhoneOtp(mobilePhone, 'register-recaptcha-container');
      setOtpConfirmation(confirmation);
      setOtpVerified(false);
      onShowToast('Firebase OTP sent to your mobile number. Enter the 6-digit code below.');
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Unable to send OTP via Firebase Phone Auth.';
      setErrorMsg(
        msg.includes('operation-not-allowed') || msg.includes('billing-not-enabled')
          ? 'Firebase Phone OTP requires SMS / test numbers enabled in Firebase Console. Mobile verification is optional—you can still create your account with email below.'
          : msg
      );
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyRegisterOtp = async () => {
    if (!otpConfirmation) return;
    setErrorMsg(null);
    setVerifyingOtp(true);
    try {
      const picked = WARD_CHOICES.find((w) => w.value === wardChoice) || WARD_CHOICES[0];
      await verifyFirebasePhoneOtp(otpConfirmation, otpCode, picked.city, picked.ward);
      setOtpVerified(true);
      onShowToast('Mobile number verified with Firebase OTP!');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid 6-digit OTP.');
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!fullName.trim() || !email.trim()) {
      setErrorMsg('Please enter your full name and email address.');
      return;
    }
    if (role === 'admin' && !staffToken.trim()) {
      setErrorMsg('Municipal Officer ID / Token is required for Staff / Admin accounts.');
      return;
    }
    if (!charterAgree) {
      setErrorMsg('Please accept the Civic Charter & Privacy Protection Protocol.');
      return;
    }

    const picked = WARD_CHOICES.find((w) => w.value === wardChoice) || WARD_CHOICES[0];
    setSubmitting(true);
    try {
      const resp = await safeJsonFetch<{ user?: AuthUserPayload; token?: string }>(
        '/api/auth/register',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: fullName.trim(),
            email: email.trim(),
            password,
            role,
            city: picked.city,
            ward: picked.ward,
            mobilePhone,
            staffToken,
          }),
        }
      );

      let createdUser = resp.data?.user;
      let createdToken = resp.data?.token;

      if (resp.staticFallback) {
        const localRes = staticRegisterUser({
          name: fullName.trim(),
          email: email.trim(),
          password,
          role,
          city: picked.city,
          ward: picked.ward,
          mobilePhone,
          staffToken,
        });
        if (localRes.error || !localRes.user || !localRes.token) {
          setErrorMsg(localRes.error || 'Account registration failed.');
          return;
        }
        createdUser = localRes.user;
        createdToken = localRes.token;
      } else if (!resp.ok || !createdUser || !createdToken) {
        setErrorMsg(resp.error || 'Account registration failed.');
        return;
      }

      onAuthSuccess(createdUser, createdToken);
      onShowToast(
        `Account created & saved for ${createdUser.name} (${createdUser.citizenId})`
      );
      onNavigate('feed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col w-full max-w-md mx-auto bg-[#ffffff] rounded-2xl shadow-sm border border-[#eeeef0] overflow-hidden pb-6">
      {/* Header */}
      <div className="px-4 @2xl:px-5 pt-4 pb-3 flex items-center justify-between border-b border-[#eeeef0]">
        <button
          type="button"
          aria-label="Go back"
          onClick={() => onNavigate('onboarding')}
          className="w-10 h-10 -ml-1 rounded-full flex items-center justify-center text-[#434652] hover:bg-[#f3f3f6] cursor-pointer"
        >
          <Icon name="arrow_back" className="text-[20px]" />
        </button>
        <h1 className="text-[16px] font-bold text-[#1a1c1e] tracking-tight">Create Account</h1>
        <button
          type="button"
          aria-label="Civic Assistance"
          onClick={() => onShowToast('Need help? Call Civic Helpdesk 112 or ward office.')}
          className="w-10 h-10 -mr-1 rounded-full flex items-center justify-center text-[#747783] hover:text-[#003b95] cursor-pointer"
        >
          <Icon name="help" className="text-[20px]" />
        </button>
      </div>

      <div className="px-4 @2xl:px-5 pt-4 space-y-5">
        {/* Brand Banner */}
        <div className="flex flex-col items-center justify-center text-center">
          <div className="w-40 h-20 flex items-center justify-center">
            <CivicImage
              src={STITCH_ASSETS.logoBanner}
              alt="Our City - Our City, Our Responsibility"
              className="w-full h-full object-contain"
              fallbackIcon="location_city"
            />
          </div>
          <p className="text-[12px] font-medium text-[#747783] mt-1">
            Citizen Governance &amp; Integrated Civic Delivery System
          </p>
        </div>

        {/* Role Selector */}
        <section>
          <span className="block text-[11px] font-semibold text-[#434652] uppercase tracking-wider mb-2">
            Select Registration Profile
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setRole('citizen')}
              className={`border-2 rounded-xl p-3 text-left transition-all cursor-pointer flex flex-col justify-between ${
                role === 'citizen'
                  ? 'border-[#003b95] bg-[#dae2ff]/35 shadow-sm'
                  : 'border-[#e2e2e5] bg-[#ffffff] hover:border-[#c4c6d4]'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="w-8 h-8 rounded-lg bg-[#dae2ff] text-[#003b95] flex items-center justify-center">
                  <Icon name="person" className="text-[18px]" />
                </div>
                {role === 'citizen' && (
                  <Icon name="check_circle" filled className="text-[#003b95] text-[18px]" />
                )}
              </div>
              <div>
                <p className="text-[12px] font-bold text-[#1a1c1e] leading-tight">
                  Resident / Citizen
                </p>
                <p className="text-[11px] text-[#747783] mt-1 leading-snug">
                  Report issues, track ward resolutions &amp; civic votes.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setRole('admin')}
              className={`border-2 rounded-xl p-3 text-left transition-all cursor-pointer flex flex-col justify-between ${
                role === 'admin'
                  ? 'border-[#003b95] bg-[#dae2ff]/35 shadow-sm'
                  : 'border-[#e2e2e5] bg-[#ffffff] hover:border-[#c4c6d4]'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="w-8 h-8 rounded-lg bg-[#ffdbcb] text-[#994614] flex items-center justify-center">
                  <Icon name="account_balance" className="text-[18px]" />
                </div>
                {role === 'admin' && (
                  <Icon name="check_circle" filled className="text-[#003b95] text-[18px]" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-1">
                  <p className="text-[12px] font-bold text-[#1a1c1e] leading-tight">
                    Staff / Admin
                  </p>
                  <span className="text-[9px] bg-[#eeeef0] text-[#434652] font-semibold px-1 rounded">
                    GOV
                  </span>
                </div>
                <p className="text-[11px] text-[#747783] mt-1 leading-snug">
                  Officer passkey &amp; municipal roster required.
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* Registration Fields */}
        <div className="space-y-3.5">
          <div>
            <label htmlFor="reg-fullname" className="block text-[12px] font-semibold text-[#1a1c1e] mb-1">
              Full Name <span className="text-[#ba1a1a]">*</span>
            </label>
            <div className="relative flex items-center">
              <Icon name="person" className="absolute left-3.5 text-[#747783] text-[18px]" />
              <input
                id="reg-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Rajesh Sharma"
                className="w-full h-11 pl-10 pr-3.5 text-[13px] bg-[#f3f3f6] border border-[#e2e2e5] rounded-xl focus:bg-[#ffffff] focus:border-[#003b95] focus:outline-none"
              />
            </div>
          </div>

          <div id="register-recaptcha-container" className="hidden" />
          <div className="space-y-2">
            <div className="flex justify-between items-center mb-1">
              <label htmlFor="reg-mobile" className="block text-[12px] font-semibold text-[#1a1c1e]">
                Mobile Number <span className="text-[#747783] font-normal">(Optional)</span>
              </label>
              <span
                className={`inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                  otpVerified
                    ? 'text-[#004c25] bg-[#97f7b1]/65'
                    : 'text-[#003b95] bg-[#dae2ff]/55'
                }`}
              >
                {otpVerified ? 'OTP Verified' : 'Firebase OTP'}
              </span>
            </div>
            <div className="relative flex">
              <div className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-[#e2e2e5] bg-[#eeeef0] text-[#434652] text-[12px] font-semibold">
                +91
              </div>
              <input
                id="reg-mobile"
                type="tel"
                maxLength={14}
                value={mobilePhone}
                onChange={(e) => {
                  setMobilePhone(e.target.value);
                  setOtpVerified(false);
                }}
                placeholder="98765 43210"
                className="w-full h-11 pl-3.5 pr-28 text-[13px] bg-[#f3f3f6] border border-[#e2e2e5] rounded-r-xl focus:bg-[#ffffff] focus:border-[#003b95] focus:outline-none"
              />
              <button
                type="button"
                disabled={sendingOtp}
                onClick={() => void handleSendRegisterOtp()}
                className="absolute right-1.5 top-1.5 bottom-1.5 px-2.5 text-[11px] font-semibold text-[#003b95] bg-[#dae2ff]/70 hover:bg-[#dae2ff] rounded-lg cursor-pointer disabled:opacity-60"
              >
                {sendingOtp ? 'Sending...' : otpConfirmation ? 'Resend OTP' : 'Send OTP'}
              </button>
            </div>

            {otpConfirmation && !otpVerified && (
              <div className="flex items-center gap-2 pt-1">
                <input
                  id="reg-otp-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit OTP"
                  className="flex-1 h-10 px-3.5 text-[13px] font-mono tracking-widest bg-[#f3f3f6] border border-[#e2e2e5] rounded-xl focus:bg-[#ffffff] focus:border-[#003b95] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={verifyingOtp}
                  onClick={() => void handleVerifyRegisterOtp()}
                  className="h-10 px-3.5 rounded-xl bg-[#004c25] hover:bg-[#003317] text-white text-[12px] font-semibold cursor-pointer disabled:opacity-60"
                >
                  {verifyingOtp ? 'Checking...' : 'Verify OTP'}
                </button>
              </div>
            )}
          </div>

          {role === 'admin' && (
            <div>
              <label htmlFor="reg-token" className="block text-[12px] font-semibold text-[#1a1c1e] mb-1">
                Municipal Officer ID / Token <span className="text-[#ba1a1a]">*</span>
              </label>
              <div className="relative flex items-center">
                <Icon name="badge" className="absolute left-3.5 text-[#994614] text-[18px]" />
                <input
                  id="reg-token"
                  type="text"
                  value={staffToken}
                  onChange={(e) => setStaffToken(e.target.value)}
                  placeholder="e.g. BMC-ENG-2026-994"
                  className="w-full h-11 pl-10 pr-3.5 text-[13px] bg-[#ffdbcb]/25 border border-[#ffb691] rounded-xl focus:bg-[#ffffff] focus:border-[#994614] focus:outline-none"
                />
              </div>
              <p className="text-[11px] text-[#747783] mt-1">
                Authorized prefixes: BMC-, MCGM-, GOV-, or ADMIN- (e.g. BMC-ENG-2026-994)
              </p>
            </div>
          )}

          <div>
            <label htmlFor="reg-email" className="block text-[12px] font-semibold text-[#1a1c1e] mb-1">
              {role === 'admin' ? (
                <>
                  Official Email Address{' '}
                  <span className="text-[#ba1a1a]">* (.gov.in / municipal.org)</span>
                </>
              ) : (
                <>
                  Email Address <span className="text-[#747783] font-normal">(Personal / Aadhaar linked)</span>
                </>
              )}
            </label>
            <div className="relative flex items-center">
              <Icon name="mail" className="absolute left-3.5 text-[#747783] text-[18px]" />
              <input
                id="reg-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={role === 'admin' ? 'officer@mcgm.gov.in' : 'citizen@example.com'}
                className="w-full h-11 pl-10 pr-3.5 text-[13px] bg-[#f3f3f6] border border-[#e2e2e5] rounded-xl focus:bg-[#ffffff] focus:border-[#003b95] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-ward" className="block text-[12px] font-semibold text-[#1a1c1e] mb-1">
              Civic Jurisdiction &amp; Ward <span className="text-[#ba1a1a]">*</span>
            </label>
            <div className="relative flex items-center">
              <Icon name="map" className="absolute left-3.5 text-[#747783] text-[18px]" />
              <select
                id="reg-ward"
                value={wardChoice}
                onChange={(e) => setWardChoice(e.target.value)}
                className="w-full h-11 pl-10 pr-9 text-[13px] bg-[#f3f3f6] border border-[#e2e2e5] rounded-xl focus:bg-[#ffffff] focus:border-[#003b95] focus:outline-none appearance-none cursor-pointer"
              >
                {WARD_CHOICES.map((w) => (
                  <option key={w.value} value={w.value}>
                    {w.label}
                  </option>
                ))}
              </select>
              <Icon
                name="expand_more"
                className="absolute right-3 text-[#747783] pointer-events-none text-[18px]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-[12px] font-semibold text-[#1a1c1e] mb-1">
              Create Password <span className="text-[#ba1a1a]">*</span>
            </label>
            <div className="relative flex items-center">
              <Icon name="lock" className="absolute left-3.5 text-[#747783] text-[18px]" />
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-11 pl-10 pr-10 text-[13px] bg-[#f3f3f6] border border-[#e2e2e5] rounded-xl focus:bg-[#ffffff] focus:border-[#003b95] focus:outline-none"
              />
              <button
                type="button"
                aria-label="Toggle password"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 text-[#747783] hover:text-[#1a1c1e] cursor-pointer"
              >
                <Icon name={showPassword ? 'visibility_off' : 'visibility'} className="text-[18px]" />
              </button>
            </div>
            <div className="mt-2 space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#747783] font-medium">Security Rating:</span>
                <span
                  className={`font-bold ${
                    strengthLevel === 'Strong'
                      ? 'text-[#004c25]'
                      : strengthLevel === 'Medium'
                        ? 'text-[#994614]'
                        : 'text-[#ba1a1a]'
                  }`}
                >
                  {strengthLevel}
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#eeeef0] rounded-full overflow-hidden flex gap-1">
                <div
                  className={`h-full w-1/3 rounded-full ${
                    strengthLevel === 'Weak' ? 'bg-[#ba1a1a]' : 'bg-[#004c25]'
                  }`}
                />
                <div
                  className={`h-full w-1/3 rounded-full ${
                    strengthLevel === 'Weak' ? 'bg-[#e2e2e5]' : 'bg-[#004c25]'
                  }`}
                />
                <div
                  className={`h-full w-1/3 rounded-full ${
                    strengthLevel === 'Strong' ? 'bg-[#004c25]' : 'bg-[#e2e2e5]'
                  }`}
                />
              </div>
            </div>
          </div>

          <div className="pt-1 space-y-2.5">
            <label className="flex items-start gap-2.5 text-[12px] text-[#434652] cursor-pointer">
              <input
                type="checkbox"
                checked={charterAgree}
                onChange={(e) => setCharterAgree(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#003b95] rounded cursor-pointer"
              />
              <span>
                I agree to the{' '}
                <span className="text-[#003b95] font-semibold">Civic Charter</span> &amp;{' '}
                <span className="text-[#003b95] font-semibold">Privacy Protection Protocol</span>.
              </span>
            </label>

            <div className="bg-[#f3f3f6] border border-[#e2e2e5] rounded-xl p-3 flex items-start gap-2.5">
              <Icon name="shield" className="text-[#003b95] text-[18px] shrink-0 mt-0.5" />
              <p className="text-[11px] leading-relaxed text-[#434652]">
                <span className="font-semibold text-[#1a1c1e]">Zero-trace citizen data protection</span>{' '}
                &amp; 256-bit encrypted municipal records. Your personal identity remains anonymous
                during public grievance logging.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-[#ffdad6] text-[#93000a] px-3.5 py-2.5 text-[12px] font-medium flex items-center gap-2"
            >
              <Icon name="error" className="text-[18px] shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="w-full h-12 bg-[#003b95] hover:bg-[#002768] disabled:opacity-60 text-white font-semibold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-[14px] cursor-pointer"
          >
            <span>{submitting ? 'Creating Account...' : 'Create Account & Continue'}</span>
            <Icon name="arrow_forward" className="text-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => {
              void onGoogleSignIn().then((signedRole) => {
                if (auth.currentUser && signedRole) {
                  onNavigate('feed');
                }
              });
            }}
            className="w-full h-11 bg-[#ffffff] hover:bg-[#f3f3f6] border border-[#e2e2e5] rounded-xl flex items-center justify-center gap-2 text-[#1a1c1e] text-[13px] font-semibold cursor-pointer"
          >
            <Icon name="cloud_sync" className="text-[18px] text-[#003b95]" />
            <span>Continue with Google (Firebase Sync)</span>
          </button>
        </div>

        <footer className="pt-3 border-t border-[#eeeef0] text-center space-y-1">
          <p className="text-[12px] text-[#434652]">
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="font-bold text-[#003b95] underline ml-1 cursor-pointer"
            >
              Sign In
            </button>
          </p>
          <p className="text-[10px] text-[#747783]">
            Municipal E-Governance Initiative · Version 4.2
          </p>
        </footer>
      </div>
    </div>
  );
}
