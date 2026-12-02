import React, { useState } from 'react';
import { HomeMode, PageTab, SubScreen } from './data';

interface FooterProps {
  mealType: 'lunch' | 'dinner';
  cartCount: number;
  onNavigateTab: (tab: PageTab) => void;
  onOpenSubScreen: (screen: SubScreen) => void;
  onSelectHomeMode: (mode: HomeMode) => void;
  onSelectCuisine: (cuisine: string) => void;
  onSelectVegOnly: () => void;
  onOpenThaliBuilder: () => void;
  onOpenOffers: () => void;
  onShowToast: (msg: string) => void;
}

interface InfoModalData {
  title: string;
  subtitle: string;
  points: string[];
}

const INFO_CONTENT: Record<string, InfoModalData> = {
  about: {
    title: 'About MakeMyThali',
    subtitle: 'Fresh Home-Style Indian Meals · A BookMyGadi Venture',
    points: [
      'MakeMyThali brings hygienic, home-style Indian tiffin & custom thali meals straight from our kitchen to your doorstep in Patna & across Bihar.',
      'Build your own personalized thali with live plate preview — choose your sabji, dal, bread, rice, and dessert.',
      'Backed by the BookMyGadi ecosystem ("Hamra Bihar, Hamri Gadi") for reliable, fast local delivery.',
    ],
  },
  story: {
    title: 'Our Kitchen & Vision',
    subtitle: 'Ghar Jaisa Swad, Har Roz',
    points: [
      'Prepared fresh twice daily for Lunch (12:00 PM – 2:00 PM) and Dinner (8:00 PM – 10:00 PM) using locally sourced ingredients.',
      'Zero artificial preservatives, RO-purified water, and separate veg & non-veg cooking stations.',
      'Affordable everyday meals starting under ₹150 with transparent pricing.',
    ],
  },
  hygiene: {
    title: 'Kitchen Hygiene & FSSAI Standards',
    subtitle: '100% Sealed, Sanitized & Freshly Packed',
    points: [
      'Daily kitchen sanitization, temperature-checked food packing, and tamper-evident meal boxes.',
      'Separate utensils and prep counters for Pure Veg and Non-Veg dishes.',
      'Delivery partners follow contactless handover and thermal bag protocols.',
    ],
  },
  faq: {
    title: 'Help & Frequently Asked Questions',
    subtitle: 'Quick answers about MakeMyThali orders & delivery',
    points: [
      'Delivery Windows: Regular Tefeen delivery runs 12–2 PM (Lunch) and 8–10 PM (Dinner). Instant 20-min delivery is also available at checkout.',
      'Custom Thali: Click "Make Thali" anytime to customize portions, add extra rotis, or pick your favorite sabji.',
      'Order Issues: Open Orders → ⋮ menu → Raise Complaint for instant ticket support, or call +91 92979 89994.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'Your data stays safe with MakeMyThali & BookMyGadi',
    points: [
      'We collect only your name, delivery address, and phone number to fulfill orders and send delivery updates.',
      'We never sell or rent your personal contact information to third-party advertisers.',
      'For data deletion or privacy requests, email support@makemythali.in.',
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    subtitle: 'MakeMyThali Service Guidelines',
    points: [
      'Orders placed during Lunch or Dinner slots are freshly prepared; promo codes like THALI50 or FIRST100 apply as per minimum order rules.',
      'Instant delivery charges (₹35) apply only when Express 20-min delivery is selected at checkout.',
      'MakeMyThali is operated in partnership with BookMyGadi in Bihar, India.',
    ],
  },
  refund: {
    title: 'Refund & Cancellation Policy',
    subtitle: 'Fair & fast resolution for every order',
    points: [
      'Orders can be cancelled before kitchen preparation begins for a full refund.',
      'In case of missing items, wrong dish, or packaging damage, raise a complaint from the Orders tab within 2 hours of delivery.',
      'Approved refunds are credited back to your original payment method within 3–5 business days.',
    ],
  },
};

export default function Footer({
  mealType,
  cartCount,
  onNavigateTab,
  onOpenSubScreen,
  onSelectHomeMode,
  onSelectCuisine,
  onSelectVegOnly,
  onOpenThaliBuilder,
  onOpenOffers,
  onShowToast,
}: FooterProps) {
  const [rating, setRating] = useState(5);
  const [email, setEmail] = useState('');
  const [infoKey, setInfoKey] = useState<string | null>(null);

  const scrollTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const goHomeAction = (fn: () => void) => {
    onNavigateTab('home');
    fn();
    scrollTop();
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      onShowToast('Please enter a valid email address');
      return;
    }
    setEmail('');
    onShowToast(`Subscribed! Daily menu & offers will be sent to ${trimmed}`);
  };

  const activeInfo = infoKey ? INFO_CONTENT[infoKey] : null;

  return (
    <>
      <footer className="site-footer" role="contentinfo">
        <div className="footer-container">
          {/* 1. Main Upper Section */}
          <div className="footer-top-grid">
            {/* Left Brand & Social Column */}
            <div className="footer-brand-col">
              <a
                href="#top"
                className="footer-brand-lockup"
                onClick={e => {
                  e.preventDefault();
                  goHomeAction(() => onSelectHomeMode('meal'));
                }}>
                <div className="footer-logo-box">
                  <span>🍛</span>
                </div>
                <div>
                  <div className="footer-brand-name">MakeMyThali</div>
                  <div className="footer-brand-tagline">
                    GHAR JAISA SWAD • PATNA, BIHAR
                  </div>
                </div>
              </a>

              <div className="footer-rating-pill">
                <span className="footer-rating-score">{rating}.0/5</span>
                <span className="footer-rating-sep">|</span>
                <span className="footer-live-dot" />
                <span className="footer-rating-count">12,400+ Happy Foodies</span>
                <div className="footer-stars" aria-label="Rate MakeMyThali">
                  {[1, 2, 3, 4, 5].map(star => (
                    <button
                      key={star}
                      type="button"
                      className={`footer-star-btn ${star <= rating ? 'filled' : ''}`}
                      onClick={() => {
                        setRating(star);
                        onShowToast(`Thanks for rating MakeMyThali ${star}/5!`);
                      }}
                      title={`Rate ${star} stars`}>
                      ★
                    </button>
                  ))}
                </div>
              </div>

              <div className="footer-social-block">
                <div className="footer-mono-label">CONNECT WITH US</div>
                <div className="footer-social-row">
                  <a
                    href="https://www.instagram.com/bookmygadii"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-social-icon ig"
                    aria-label="Instagram"
                    title="Instagram">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="2" y="2" width="20" height="20" rx="5" />
                      <circle cx="12" cy="12" r="4" />
                      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
                    </svg>
                  </a>
                  <a
                    href="https://www.facebook.com/profile.php?id=61568861025602"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-social-icon fb"
                    aria-label="Facebook"
                    title="Facebook">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                      <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
                    </svg>
                  </a>
                  <a
                    href="https://youtube.com/@bookmygadi"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-social-icon yt"
                    aria-label="YouTube"
                    title="YouTube">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                      <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.78 12 4.78 12 4.78s-5.93 0-7.64.46A2.75 2.75 0 0 0 2.42 7.2 28.7 28.7 0 0 0 2 12a28.7 28.7 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.95c1.71.46 7.64.46 7.64.46s5.93 0 7.64-.46a2.75 2.75 0 0 0 1.94-1.95A28.7 28.7 0 0 0 22 12a28.7 28.7 0 0 0-.42-4.81zM10 15.11V8.89L15.4 12 10 15.11z" />
                    </svg>
                  </a>
                  <a
                    href="https://linkedin.com/company/bookmygadi"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-social-icon li"
                    aria-label="LinkedIn"
                    title="LinkedIn">
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor">
                      <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z" />
                    </svg>
                  </a>
                  <a
                    href="https://x.com/bookmygadi"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-social-icon x"
                    aria-label="X"
                    title="X (Twitter)">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                  </a>
                  <a
                    href="https://whatsapp.com/channel/0029VbDHFNnHgZWbSXtnyr1L"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-wa-pill">
                    <span>💬</span> Join WhatsApp Channel
                  </a>
                </div>
              </div>
            </div>

            {/* Right 5 Navigation Columns */}
            <div className="footer-nav-grid">
              {/* Column 1: COMPANY */}
              <div className="footer-col">
                <h5 className="footer-col-title">COMPANY</h5>
                <ul className="footer-link-list">
                  <li>
                    <button type="button" onClick={() => setInfoKey('about')}>
                      About MakeMyThali
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => setInfoKey('story')}>
                      Our Kitchen Story
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenOffers();
                      }}>
                      Active Offers <span className="badge-live">LIVE</span>
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => setInfoKey('hygiene')}>
                      Hygiene &amp; FSSAI
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => setInfoKey('faq')}>
                      Customer Feedback <span className="badge-new">NEW</span>
                    </button>
                  </li>
                </ul>
              </div>

              {/* Column 2: MENU & THALI */}
              <div className="footer-col">
                <h5 className="footer-col-title">MENU &amp; THALI</h5>
                <ul className="footer-link-list">
                  <li>
                    <button type="button" onClick={onOpenThaliBuilder}>
                      Make My Thali <span className="badge-new">HOT</span>
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => goHomeAction(() => onSelectHomeMode('meal'))}>
                      {mealType === 'lunch' ? 'Lunch Specials' : 'Dinner Specials'}
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => goHomeAction(() => onSelectHomeMode('thali'))}>
                      Thali Combos
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => goHomeAction(() => onSelectHomeMode('antykitch'))}>
                      AntyKitch Specials
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => goHomeAction(() => onSelectCuisine('bihari'))}>
                      Bihari &amp; North Indian
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => goHomeAction(() => onSelectVegOnly())}>
                      Pure Veg Menu
                    </button>
                  </li>
                </ul>
              </div>

              {/* Column 3: BOOKMYGADI (Sister Brand) */}
              <div className="footer-col">
                <h5 className="footer-col-title">BOOKMYGADI</h5>
                <ul className="footer-link-list">
                  <li>
                    <a
                      href="https://www.bookmygadi.app/"
                      target="_blank"
                      rel="noopener noreferrer">
                      BookMyGadi.app <span className="badge-brand">OUR BRAND</span>
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://play.google.com/store/apps/details?id=com.bookmygadi.user"
                      target="_blank"
                      rel="noopener noreferrer">
                      User Ride App <span className="badge-live">LIVE</span>
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://www.bookmygadi.app/#instant-ride"
                      target="_blank"
                      rel="noopener noreferrer">
                      Cab, Auto &amp; Bike
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://www.bookmygadi.app/#reserve-ride"
                      target="_blank"
                      rel="noopener noreferrer">
                      Outstation &amp; Wedding
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://www.bookmygadi.app/rider"
                      target="_blank"
                      rel="noopener noreferrer">
                      Become a Driver
                    </a>
                  </li>
                </ul>
              </div>

              {/* Column 4: ORDER & ACCOUNT */}
              <div className="footer-col">
                <h5 className="footer-col-title">MY ACCOUNT</h5>
                <ul className="footer-link-list">
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenSubScreen('cart');
                        scrollTop();
                      }}>
                      View Cart ({cartCount})
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigateTab('orders');
                        scrollTop();
                      }}>
                      Track My Orders
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenSubScreen('addresses');
                        scrollTop();
                      }}>
                      Saved Addresses
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigateTab('profile');
                        scrollTop();
                      }}>
                      Profile &amp; Spend
                    </button>
                  </li>
                </ul>
              </div>

              {/* Column 5: SUPPORT */}
              <div className="footer-col">
                <h5 className="footer-col-title">SUPPORT</h5>
                <ul className="footer-link-list">
                  <li>
                    <button type="button" onClick={() => setInfoKey('faq')}>
                      Help &amp; FAQ
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => setInfoKey('privacy')}>
                      Privacy Policy
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => setInfoKey('terms')}>
                      Terms &amp; Conditions
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => setInfoKey('refund')}>
                      Refund &amp; Cancellation
                    </button>
                  </li>
                  <li>
                    <a
                      href="https://www.bookmygadi.app/legal-hub.html"
                      target="_blank"
                      rel="noopener noreferrer">
                      Legal Hub
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* 2. Middle Utility Card */}
          <div className="footer-utility-card">
            <a
              href="https://play.google.com/store/apps/details?id=com.bookmygadi.user"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-app-callout">
              <div className="footer-app-icon">📱</div>
              <div>
                <div className="footer-app-title">
                  BookMyGadi Ecosystem <span className="badge-live">LIVE NOW</span>
                </div>
                <div className="footer-app-sub">
                  Our Ride &amp; Delivery App on Google Play →
                </div>
              </div>
            </a>

            <form className="footer-subscribe-form" onSubmit={handleSubscribe}>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="Subscribe for daily menu & offer updates..."
                aria-label="Email for menu and offer updates"
              />
              <button type="submit">Subscribe</button>
            </form>

            <div className="footer-contact-links">
              <a href="tel:+919297989994" className="footer-contact-item">
                <span className="footer-contact-icon">📞</span>
                <span>+91 92979 89994</span>
              </a>
              <a href="mailto:support@makemythali.in" className="footer-contact-item">
                <span className="footer-contact-icon">✉️</span>
                <span>Support</span>
              </a>
            </div>
          </div>
        </div>

        {/* 3. Bottom Copyright & Legal Bar */}
        <div className="footer-bottom-bar">
          <div className="footer-bottom-inner">
            <div className="footer-copy">
              © 2026 MakeMyThali · A{' '}
              <a
                href="https://www.bookmygadi.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-bmg-inline">
                BookMyGadi
              </a>{' '}
              Venture. All rights reserved. Patna, Bihar.
            </div>
            <div className="footer-legal-links">
              <button type="button" onClick={() => setInfoKey('privacy')}>
                Privacy
              </button>
              <span>•</span>
              <button type="button" onClick={() => setInfoKey('terms')}>
                Terms
              </button>
              <span>•</span>
              <button type="button" onClick={() => setInfoKey('refund')}>
                Refunds
              </button>
              <span>•</span>
              <button type="button" onClick={() => setInfoKey('hygiene')}>
                Safety
              </button>
              <span>•</span>
              <span className="footer-made-in">Made in India 🇮🇳</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Footer Info Modal */}
      {activeInfo && (
        <div className="modal-backdrop" onClick={() => setInfoKey(null)}>
          <div
            className="surface-card footer-info-modal"
            onClick={e => e.stopPropagation()}>
            <div className="footer-modal-head">
              <div>
                <h3 style={{ margin: 0 }}>{activeInfo.title}</h3>
                <p className="footer-modal-sub">{activeInfo.subtitle}</p>
              </div>
              <button
                type="button"
                className="footer-modal-close"
                onClick={() => setInfoKey(null)}>
                ✕
              </button>
            </div>
            <ul className="footer-modal-list">
              {activeInfo.points.map((pt, idx) => (
                <li key={idx}>{pt}</li>
              ))}
            </ul>
            <div className="footer-modal-actions">
              <button
                type="button"
                className="btn-cart"
                onClick={() => setInfoKey(null)}>
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
