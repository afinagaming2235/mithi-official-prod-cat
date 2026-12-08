import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Footer from '../components/shared/Footer';
import Navbar from '../components/shared/Navbar';
import { authApi } from '../api/auth';
import tarsierImg from '../assets/login/mithi-tarsier.png';

const HELP_TOPICS = [
  {
    icon: '📦',
    title: 'Orders',
    description: 'Review your purchases and order details.',
    link: '/purchase-history',
    action: 'View purchase history',
  },
  {
    icon: '🚚',
    title: 'Delivery tracking',
    description: 'Check the latest status of an active delivery.',
    link: '/delivery-status',
    action: 'Track a delivery',
  },
  {
    icon: '🧭',
    title: 'Shipping & delivery',
    description: 'Learn about delivery estimates and shipping fees.',
    link: '/terms#shipping',
    action: 'Read shipping information',
  },
  {
    icon: '↩',
    title: 'Returns & refunds',
    description: 'See eligibility details and refund information.',
    link: '/terms#return',
    action: 'Read the return policy',
  },
];

export default function HelpCenterPage() {
  const { hash } = useLocation();
  const [accountStatus, setAccountStatus] = useState('checking');
  const [accountError, setAccountError] = useState('');

  useEffect(() => {
    const target = hash ? document.getElementById(hash.slice(1)) : null;
    if (target) {
      target.scrollIntoView({ block: 'start' });
    } else {
      window.scrollTo({ top: 0 });
    }
  }, [hash]);

  useEffect(() => {
    let active = true;
    authApi.profile()
      .then(res => {
        if (active) setAccountStatus(res.user ? 'signed-in' : 'signed-out');
      })
      .catch(error => {
        if (!active) return;
        if (error.status === 401) {
          setAccountStatus('signed-out');
          return;
        }
        setAccountError(error.message);
        setAccountStatus('error');
      });
    return () => { active = false; };
  }, []);

  return (
    <>
      <Navbar />
      <main className="help-center-page">
        <section className="help-center-hero">
          <div className="help-center-hero-copy">
            <span className="help-center-eyebrow">MITHI CUSTOMER SERVICE</span>
            <h1>How can we help?</h1>
            <p>Find clear answers and the right place to manage your orders, delivery, and returns.</p>
            <div className="help-center-hero-actions">
              <Link to="/purchase-history" className="help-center-primary-link">View your orders</Link>
              <a href="#help-topics" className="help-center-secondary-link">Browse help topics</a>
            </div>
          </div>
          <img className="help-center-mascot" src={tarsierImg} alt="" aria-hidden="true" />
        </section>

        <section className="help-center-section" id="help-topics">
          <div className="help-center-section-heading">
            <div>
              <span className="help-center-eyebrow">QUICK LINKS</span>
              <h2>What do you need help with?</h2>
            </div>
          </div>
          <div className="help-center-topic-grid">
            {HELP_TOPICS.map(topic => (
              <article className="help-center-topic" key={topic.title}>
                <span className="help-center-topic-icon" aria-hidden="true">{topic.icon}</span>
                <h3>{topic.title}</h3>
                <p>{topic.description}</p>
                <Link to={topic.link}>{topic.action}<span aria-hidden="true"> ›</span></Link>
              </article>
            ))}
          </div>
        </section>

        <section className="help-center-section help-center-faq" id="faq" aria-labelledby="help-faq-title">
          <div className="help-center-section-heading">
            <div>
              <span className="help-center-eyebrow">COMMON QUESTIONS</span>
              <h2 id="help-faq-title">Answers at a glance</h2>
            </div>
          </div>
          <div className="help-center-faq-list">
            <details id="account-help">
              <summary>How can I manage my account?</summary>
              <p>Visit your <Link to="/profile">Profile</Link> to review your account information.</p>
            </details>
            <details id="voucher-help">
              <summary>Where can I find vouchers and offers?</summary>
              <p>Open <Link to="/vouchers">Vouchers</Link> to browse available offers.</p>
            </details>
            <details>
              <summary>Where can I see my orders?</summary>
              <p>Open your <Link to="/purchase-history">Purchase History</Link> to review your orders and order details.</p>
            </details>
            <details>
              <summary>How do I track a delivery?</summary>
              <p>Visit <Link to="/delivery-status">Delivery Status</Link> to check the latest updates for your delivery.</p>
            </details>
            <details>
              <summary>What if my item arrives damaged or incorrect?</summary>
              <p>Review the <Link to="/terms#return">Returns &amp; Refunds policy</Link> for eligibility and next steps.</p>
            </details>
            <details>
              <summary>Where can I find shipping estimates and fees?</summary>
              <p>See <Link to="/terms#shipping">Shipping &amp; Delivery</Link> for delivery estimates and shipping fee details.</p>
            </details>
          </div>
        </section>

        <section className="help-center-complaints" id="more-help">
          <div>
            <span className="help-center-eyebrow">NEED MORE HELP?</span>
            <h2>Still need a hand?</h2>
            <p>For order, delivery, or item concerns, start with your order details and the available next steps.</p>
          </div>
          {accountStatus === 'checking' && <p className="help-center-account-status" role="status">Checking your account…</p>}
          {accountStatus === 'signed-in' && (
            <div className="help-center-complaint-actions">
              <Link to="/purchase-history">Go to Purchase History</Link>
              <Link to="/delivery-status">Check Delivery Status</Link>
            </div>
          )}
          {accountStatus === 'signed-out' && (
            <div className="help-center-guest-actions">
              <p>Kindly sign up to access personalized order help. Already have an account? Log in.</p>
              <div className="help-center-complaint-actions">
                <Link to="/login?mode=signup" className="auth-btn auth-signup">Sign up</Link>
                <Link to="/login" className="auth-btn auth-login">Log in</Link>
              </div>
            </div>
          )}
          {accountStatus === 'error' && (
            <p className="help-center-account-status" role="alert">
              We couldn’t verify your account: {accountError}
            </p>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
