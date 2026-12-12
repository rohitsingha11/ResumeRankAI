import './App.css';
import CandidateDashboard from './CandidateDashboard';
import SuperAdminDashboard from './SuperAdminDashboard';
import HRDashboard from './HRDashboard';
import { useState, useEffect } from 'react';
import {
  Mail,
  MapPin,
  Phone,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowLeft,
  ShieldCheck,
  UserRound,
  BriefcaseBusiness
} from 'lucide-react';
import {
  FaLinkedin,
  FaGithub,
  FaInstagram
} from 'react-icons/fa';

function App() {
  const [showLogin, setShowLogin] = useState(true);
  const [role, setRole] = useState('candidate');
  const [loginMethod, setLoginMethod] = useState('email');

  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
// OTP Authentication States
const [otp, setOtp] = useState('');
const [otpSent, setOtpSent] = useState(false);
const [showForgotPassword, setShowForgotPassword] = useState(false);
// Password Reset States
const [resetStep, setResetStep] = useState(1);
const [resetOtp, setResetOtp] = useState('');
const [resetToken, setResetToken] = useState('');
const [newPassword, setNewPassword] = useState('');
const [isLoading, setIsLoading] = useState(false);
const [authError, setAuthError] = useState('');
const [authMessage, setAuthMessage] = useState('');
const [resetEmail, setResetEmail] = useState('');

const [accessToken, setAccessToken] = useState(
  () => sessionStorage.getItem('accessToken') || ''
);

const [currentUser, setCurrentUser] = useState(null);

const API_BASE_URL = 'http://127.0.0.1:8000';
useEffect(() => {
  if (!accessToken || currentUser) return;

  const loadUser = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Session expired. Please login again.');
      }

      const userData = await response.json();
      setCurrentUser(userData);

    } catch (error) {
      sessionStorage.removeItem('accessToken');
      setAccessToken('');
      setCurrentUser(null);
      setAuthError(error.message);
      setShowLogin(true);
    }
  };

  loadUser();
}, [accessToken, currentUser]);

const handleLogin = async (e) => {
  e.preventDefault();

  setAuthError('');
  setAuthMessage('');
  setIsLoading(true);

  try {
    let response;
    let data;

    // CANDIDATE LOGIN USING EMAIL OTP
    if (role === 'candidate') {

      // First: Request OTP
      if (!otpSent) {
        response = await fetch(
          `${API_BASE_URL}/auth/request-otp`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
           body: JSON.stringify({
           identifier: email.trim()
          })
          }
        );

      } else {
        // Second: Verify OTP
        response = await fetch(
          `${API_BASE_URL}/auth/verify-otp`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              identifier: email.trim(),
              otp: otp.trim()
            })
          }
        );
      }

    } else {
      // HR / ADMIN LOGIN
      response = await fetch(
        `${API_BASE_URL}/auth/login`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
          email: email.trim(),
          password: password
        })
        }
      );
    }

    data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.detail || 'Authentication failed.'
      );
    }

    // OTP REQUEST SUCCESS
    if (role === 'candidate' && !otpSent) {
      setOtpSent(true);
      setAuthMessage(
        'OTP request processed. Check your email.'
      );
      return;
    }

    // LOGIN SUCCESS
    if (!data.access_token) {
      throw new Error('Access token not received.');
    }

    setAccessToken(data.access_token);
    sessionStorage.setItem('accessToken', data.access_token);

    const profileResponse = await fetch(
  `${API_BASE_URL}/auth/me`,
  {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${data.access_token}`,
      'Content-Type': 'application/json'
    }
  }
);

     const profileData = await profileResponse.json();

       if (!profileResponse.ok) {
       throw new Error(
       profileData.detail || 'Unable to load profile.'
      );
}

setCurrentUser(profileData);

setAuthMessage('Login successful! Profile loaded.');

console.log('Logged-in User:', profileData);

  } catch (error) {
    setAuthError(
      error.message || 'Something went wrong.'
    );

  } finally {
    setIsLoading(false);
  }
};

// STEP 1: REQUEST PASSWORD RESET OTP
const handleResetRequest = async (e) => {
  e.preventDefault();

  setAuthError('');
  setAuthMessage('');
  setIsLoading(true);

  try {
    const response = await fetch(
      `${API_BASE_URL}/auth/password-reset/request-otp`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            email: resetEmail.trim()

        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || 'Unable to send OTP.');
    }

    setResetStep(2);
    setAuthMessage(
      'If your account is eligible, a reset OTP has been sent to your email.'
    );

  } catch (error) {
    setAuthError(error.message);
  } finally {
    setIsLoading(false);
  }
};


// STEP 2: VERIFY PASSWORD RESET OTP
const handleResetVerify = async (e) => {
  e.preventDefault();

  setAuthError('');
  setAuthMessage('');
  setIsLoading(true);

  try {
    const response = await fetch(
      `${API_BASE_URL}/auth/password-reset/verify-otp`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: resetEmail.trim(),
          otp: resetOtp.trim()
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || 'OTP verification failed.');
    }

    setResetToken(data.reset_token);
    setResetStep(3);
    setAuthMessage('OTP verified successfully.');

  } catch (error) {
    setAuthError(error.message);
  } finally {
    setIsLoading(false);
  }
};


// STEP 3: SET NEW PASSWORD
const handleResetConfirm = async (e) => {
  e.preventDefault();

  setAuthError('');
  setAuthMessage('');
  setIsLoading(true);

  try {
    const response = await fetch(
      `${API_BASE_URL}/auth/password-reset/reset`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          reset_token: resetToken,
          new_password: newPassword
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || 'Password reset failed.');
    }

    setResetStep(1);
    setResetOtp('');
    setResetToken('');
    setNewPassword('');
    setPassword('');
    setShowForgotPassword(false);
    setAuthMessage(data.message);

  } catch (error) {
    setAuthError(error.message);
  } finally {
    setIsLoading(false);
  }
};

// Open Candidate Dashboard after successful login

if (currentUser?.role === 'candidate') {
  return (
            <CandidateDashboard
            user={currentUser}
            accessToken={accessToken}
            onLogout={() => {
             setCurrentUser(null);
             setAccessToken('');
             sessionStorage.removeItem('accessToken');
              setOtp('');
              setOtpSent(false);
              setAuthMessage('');
               setAuthError('');
                setShowLogin(true);
  }}
/>

  );
}
if (currentUser?.role === 'superadmin') {
    console.log('SUPERADMIN DASHBOARD OPENING', currentUser);
  return (
    <SuperAdminDashboard
      user={currentUser}
      accessToken={accessToken}
      onLogout={() => {
        setCurrentUser(null);
        setAccessToken('');
        sessionStorage.removeItem('accessToken');
        setAuthMessage('');
        setAuthError('');
        setShowLogin(true);
      }}
    />
  );
}

// HR DASHBOARD
if (currentUser?.role === 'hr') {
  return (
    <HRDashboard
      user={currentUser}
      accessToken={accessToken}
      onLogout={() => {
        setCurrentUser(null);
        setAccessToken('');
        sessionStorage.removeItem('accessToken');
        setAuthMessage('');
        setAuthError('');
        setShowLogin(true);
      }}
    />
  );
}

if (showLogin) {
  if (showForgotPassword) {
  return (
         <div className="auth-page forgot-password-page">
         <div className="auth-wrapper">
          <div className="auth-form-panel">
          <div className="auth-form-container">

            <h2>Reset Your Password</h2>

              <form
         onSubmit={
         resetStep === 1
         ? handleResetRequest
          : resetStep === 2
          ? handleResetVerify
          : handleResetConfirm
             }
             >
      {resetStep === 1 && (
            <>
      <p>Enter your registered email address.</p>

      <div className="auth-input-group">
        <label className="auth-label">Email Address</label>
        <div className="auth-input-box">
          <Mail size={19} />
          <input
            type="email"
            placeholder="Enter your email"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            required
          />
        </div>
      </div>
    </>
  )}

  {resetStep === 2 && (
    <>
      <p>Enter the OTP sent to your registered Gmail.</p>

      <div className="auth-input-group">
        <label className="auth-label">Verification OTP</label>
        <div className="auth-input-box">
          <ShieldCheck size={19} />
          <input
            type="text"
            placeholder="Enter 6-digit OTP"
            value={resetOtp}
            onChange={(e) => setResetOtp(e.target.value)}
            maxLength={6}
            required
          />
        </div>
      </div>
    </>
  )}

  {resetStep === 3 && (
    <>
      <p>Create your new password.</p>

      <div className="auth-input-group">
        <label className="auth-label">New Password</label>
        <div className="auth-input-box">
          <LockKeyhole size={19} />
          <input
            type="password"
            placeholder="Enter new password (minimum 12 characters)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            minLength={12}
            maxLength={128}
            required
          />
        </div>
      </div>
    </>
  )}

  {authError && (
    <p className="auth-error">{authError}</p>
  )}

  {authMessage && (
    <p className="auth-success">{authMessage}</p>
  )}

  <button
    type="submit"
    className="auth-submit-btn"
    disabled={isLoading}
  >
    {isLoading
      ? 'Please wait...'
      : resetStep === 1
      ? 'Send Reset OTP'
      : resetStep === 2
      ? 'Verify OTP'
      : 'Reset Password'}
  </button>

  <button
    type="button"
    onClick={() => {
      setShowForgotPassword(false);
      setResetStep(1);
      setResetOtp('');
      setResetToken('');
      setNewPassword('');
      setAuthError('');
      setAuthMessage('');
          }}
            >
        Back to Login
          </button>

            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
  return (
    <div className="auth-page forgot-password-page">

      <div className="auth-wrapper">

        {/* LEFT BRANDING SECTION */}
        <div className="auth-brand-panel">

          <button
            className="auth-back"
            onClick={() => setShowLogin(false)}
          >
            <ArrowLeft size={18} />
            Back to Home
          </button>

          <div className="auth-brand-content">

            <h1>
              ResumeRank<span>AI</span>
            </h1>

            <p className="auth-brand-tagline">
              Smart Resume Screening. Faster Hiring.
            </p>

            <div className="auth-illustration">
              <div className="auth-icon-circle">
                <ShieldCheck size={65} />
              </div>

              <h2>Hire Smarter with AI</h2>

              <p>
                Discover top talent, analyze resumes
                and make better hiring decisions
                with intelligent AI technology.
              </p>
            </div>

            <div className="auth-brand-footer">
              © 2026 ResumeRankAI. All rights reserved.
            </div>

          </div>
        </div>

        {/* RIGHT LOGIN SECTION */}
        <div className="auth-form-panel">

          <div className="auth-form-container">

            <div className="auth-mobile-logo">
              ResumeRank<span>AI</span>
            </div>

            <div className="auth-heading">
              <span className="auth-welcome-icon">
                <UserRound size={24} />
              </span>

              <h2>Welcome Back!</h2>

              <p>
                Sign in to continue to your account.
              </p>
            </div>

            {/* ROLE TABS */}
            <div className="auth-role-tabs">

              <button
                type="button"
                className={role === 'candidate' ? 'active' : ''}
                onClick={() => {
                  setRole('candidate');
                  setLoginMethod('email');
                }}
              >
                <UserRound size={17} />
                Candidate
              </button>

              <button
                type="button"
                className={role === 'hr' ? 'active' : ''}
                onClick={() => setRole('hr')}
              >
                <BriefcaseBusiness size={17} />
                HR
              </button>

              <button
                type="button"
                className={role === 'admin' ? 'active' : ''}
                onClick={() => setRole('admin')}
              >
                <ShieldCheck size={17} />
                Admin
              </button>

            </div>

            <form onSubmit={handleLogin}>

              {/* CANDIDATE LOGIN METHOD */}
              {role === 'candidate' && (
                <>
                  <label className="auth-label">
                    Login Using
                  </label>

                    <div className="auth-method-tabs">
                        <button
                       type="button"
                    className={loginMethod === 'email' ? 'active' : ''}
                    onClick={() => setLoginMethod('email')}
                                >
                    <Mail size={22} />
                    <span>Email Address</span>
           </button>
                        <button
                    type="button"
              className={loginMethod === 'mobile' ? 'active' : ''}
              onClick={() => setLoginMethod('mobile')}
                          >
                    <Phone size={22} />
                    <span>Mobile Number</span>
                        </button>
                    </div>
                       </>
              )}

              {/* EMAIL FIELD */}
              {(role !== 'candidate' || loginMethod === 'email') && (
                <div className="auth-input-group">

                  <label className="auth-label">
                    Email Address
                  </label>

                  <div className="auth-input-box">
                    <Mail size={19} />

                    <input
                      type="email"
                      placeholder="Enter your email address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>

                </div>
              )}

{/* OTP INPUT FIELD */}
{role === 'candidate' && otpSent && (
  <div className="auth-input-group">

    <label className="auth-label">
      Enter Email OTP
    </label>

    <div className="auth-input-box">
      <LockKeyhole size={19} />

      <input
        type="text"
        placeholder="Enter 6 digit OTP"
        value={otp}
        onChange={(e) => setOtp(e.target.value)}
        maxLength={6}
        pattern="[0-9]{6}"
        required
      />
    </div>

  </div>
)}

              {/* MOBILE FIELD */}
              {role === 'candidate' && loginMethod === 'mobile' && (
                <div className="auth-input-group">

                  <label className="auth-label">
                    Mobile Number
                  </label>

                  <div className="auth-input-box">
                    <Phone size={19} />

                    <input
                      type="tel"
                      placeholder="Enter your mobile number"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      pattern="[0-9]{10}"
                      maxLength={10}
                      required
                    />
                  </div>

                </div>
              )}

              {/* PASSWORD */}
               {role !== 'candidate' && (
                   <div className="auth-input-group">
                     <div className="auth-password-heading">
                  <label className="auth-label">
                    Password
                  </label>
                </div>

                <div className="auth-input-box">
                  <LockKeyhole size={19} />

                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword
                      ? <EyeOff size={19} />
                      : <Eye size={19} />
                    }
                  </button>

                </div>

              </div>
               )}
              {/* FORGOT PASSWORD */}
              <div className="auth-forgot">
  <button
    type="button"
    onClick={() => {
      setShowForgotPassword(true);
      setResetStep(1);
      setResetEmail(email);
      setAuthError('');
      setAuthMessage('');
    }}
  >
    Forgot Password?
  </button>
</div>
              {/* LOGIN BUTTON */}
              <button
                 type="submit"
                 className="auth-submit-btn"
                  disabled={isLoading}
                     >
                    {isLoading
                    ? 'Please Wait...'
                    : role === 'candidate'
                       ? otpSent
                       ? 'Verify OTP'
                        : 'Send OTP'
                          : 'Sign In'
  }

               <ArrowLeft className="auth-arrow" size={19} />
              </button>
            </form>
            <div className="auth-divider">
              <span>SECURE LOGIN</span>
            </div>

            <p className="auth-register">
              Don't have an account?

              <button
                type="button"
                onClick={() =>
                  alert('Registration functionality will be connected next.')
                }
              >
                Create Account
              </button>
            </p>

            <p className="auth-security">
              <ShieldCheck size={15} />
              Your information is protected and secure.
            </p>

          </div>
        </div>

      </div>
    </div>
  );
}
  return (
    <div className="website">

      {/* NAVBAR */}
      <nav className="navbar">
        <h2>ResumeRank<span>AI</span></h2>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#features">Features</a>
          <a href="#how">How It Works</a>
          <a href="#contact">Contact</a>
        </div>

        <button
  className="login-btn"
  onClick={() => setShowLogin(true)}
>
  Login
</button>
      </nav>

      {/* HERO SECTION */}
      <section className="hero" id="home">
        <div className="hero-content">
          <p className="tagline">AI POWERED RECRUITMENT</p>

          <h1>
            Hire Smarter.<br />
            Find the <span>Right Talent.</span>
          </h1>

          <p className="description">
            Discover, analyze and rank candidates using
            intelligent AI-powered resume screening.
          </p>

          <button
           className="primary-btn"
         onClick={() => setShowLogin(true)}
                  >
               Get Started →
             </button>

          <button
           className="secondary-btn"
            onClick={() => {
              document.getElementById('features')
                 ?.scrollIntoView({ behavior: 'smooth' });
           }}
            >
              Explore Features
                </button>
        </div>

        <div className="hero-card">
          <h3>Resume Analysis</h3>
          <p>Candidate Match Score</p>
          <h1>96%</h1>

          <div className="progress">
            <div></div>
          </div>

          <p>Skills matched successfully</p>
        </div>
      </section>

      {/* FEATURES */}
      <section className="features" id="features">
        <h2>Powerful Features</h2>
        <p>Everything you need for smarter recruitment.</p>

        <div className="feature-grid">

          <div className="feature-card">
            <h3>📄 Resume Parsing</h3>
            <p>Automatically extract candidate information.</p>
          </div>

          <div className="feature-card">
            <h3>🤖 AI Matching</h3>
            <p>Match candidate skills with job requirements.</p>
          </div>

          <div className="feature-card">
            <h3>📊 Smart Ranking</h3>
            <p>Rank candidates based on matching scores.</p>
          </div>

        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="how" id="how">
        <h2>How It Works</h2>

        <div className="steps">
          <p>01. Upload Resume</p>
          <p>02. AI Analyzes Skills</p>
          <p>03. Get Candidate Rankings</p>
        </div>
      </section>

      {/* PREMIUM FOOTER */}
      <footer className="premium-footer" id="contact">

        <div className="footer-container">

          {/* BRAND */}
          <div className="footer-brand">
            <h2>
              ResumeRank<span>AI</span>
            </h2>

            <p className="footer-tagline">
              Smarter Hiring. Better Talent. Faster Recruitment.
            </p>

            <p className="footer-description">
              An AI-powered recruitment platform that helps
              companies discover, analyze and rank candidates
              through intelligent resume screening.
            </p>

            <div className="footer-social">

              <a
                href="https://www.linkedin.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
              >
                <FaLinkedin />
              </a>

              <a
                href="https://github.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
              >
                <FaGithub />
              </a>

              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
              >
                <FaInstagram />
              </a>

            </div>
          </div>

          {/* QUICK LINKS */}
          <div className="footer-column">
            <h3>Quick Links</h3>
            <a href="#home">Home</a>
            <a href="#features">Features</a>
            <a href="#how">How It Works</a>
            <a href="#contact">Contact Us</a>
          </div>

          {/* SERVICES */}
          <div className="footer-column">
            <h3>Our Services</h3>
            <a href="#features">Resume Parsing</a>
            <a href="#features">ATS Score Analysis</a>
            <a href="#features">AI Resume Matching</a>
            <a href="#features">Candidate Ranking</a>
          </div>

          {/* USERS */}
          <div className="footer-column">
            <h3>For Users</h3>
            <a href="#contact">For Candidates</a>
            <a href="#contact">For Recruiters</a>
            <a href="#contact">Candidate Login</a>
            <a href="#contact">HR Login</a>
          </div>

          {/* CONTACT */}
          <div className="footer-column">
            <h3>Contact Us</h3>

            <p>
              <MapPin size={16} />
              India
            </p>

            <p>AI Recruitment Platform</p>

            <a href="mailto:support@resumeranker.ai">
              <Mail size={16} />
              Email Support
            </a>

            <a href="#contact">Get In Touch</a>
          </div>

        </div>

        {/* NEWSLETTER */}
        <div className="footer-newsletter">

          <div>
            <h3>Stay Updated with ResumeRankAI</h3>

            <p>
              Get the latest recruitment insights and AI hiring updates.
            </p>
          </div>

          <div className="newsletter-form">
            <input
              type="email"
              placeholder="Enter your email address"
            />

            <button type="button">Subscribe</button>
          </div>

        </div>

        {/* FOOTER BOTTOM */}
        <div className="footer-bottom">

          <p>
            © 2026 ResumeRankAI. All Rights Reserved.
          </p>

          <div className="footer-legal">
            <a href="#contact">Privacy Policy</a>
            <a href="#contact">Terms & Conditions</a>
            <a href="#contact">Cookie Policy</a>
          </div>

        </div>

      </footer>

    </div>
  )
}

export default App
