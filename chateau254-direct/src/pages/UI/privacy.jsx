import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiShield } from 'react-icons/fi';
import './styles/privacy.css';

const Privacy = () => {
  const navigate = useNavigate();

  return (
    <main className="privacy-page">
      <header className="privacy-header">
        <button className="privacy-back" type="button" onClick={() => navigate(-1)}>
          <FiArrowLeft /> Back
        </button>
        <div className="privacy-icon-wrap">
          <FiShield className="privacy-icon" />
        </div>
        <h1>Privacy Policy</h1>
        <p className="privacy-eyebrow">Last updated: December 2026</p>
      </header>

      <article className="privacy-body">
        <section className="privacy-section">
          <h2>1. Information We Collect</h2>
          <p>
            We collect information you provide directly to us, such as your full name, phone
            number, email address, delivery address, and location coordinates when you place an
            order or create an account. We also collect order details, payment references, and
            preferences you share with us.
          </p>
        </section>

        <section className="privacy-section">
          <h2>2. How We Use Your Information</h2>
          <p>
            We use your information to process and fulfill your orders, communicate with you about
            your orders, provide customer support, and improve our services. Location data helps
            our riders deliver to you efficiently.
          </p>
        </section>

        <section className="privacy-section">
          <h2>3. Sharing Your Information</h2>
          <p>
            We do not sell your personal information. We may share details with our delivery
            riders and payment partners solely to fulfill your order. We do not share your data
            with third parties for marketing purposes.
          </p>
        </section>

        <section className="privacy-section">
          <h2>4. Age Data for Wine Orders</h2>
          <p>
            When your order includes wine, we collect your age to confirm you meet the required
            age parameter. This information is used only to verify eligibility for wine purchases
            and is not used for any other purpose.
          </p>
        </section>

        <section className="privacy-section">
          <h2>5. Cookies and Tracking</h2>
          <p>
            We use cookies and similar technologies to remember your preferences, maintain your
            session, and analyze site usage. You may disable cookies through your browser
            settings, though some features may not work properly.
          </p>
        </section>

        <section className="privacy-section">
          <h2>6. Data Security</h2>
          <p>
            We implement reasonable technical and organizational measures to protect your personal
            information from unauthorized access, disclosure, alteration, or destruction. However,
            no method of transmission over the internet is 100% secure.
          </p>
        </section>

        <section className="privacy-section">
          <h2>7. Your Rights</h2>
          <p>
            You may request access to, correction of, or deletion of your personal data by
            contacting Château254. We will respond to valid requests in accordance with
            applicable law.
          </p>
        </section>

        <section className="privacy-section">
          <h2>8. Retention</h2>
          <p>
            We retain your personal information only as long as necessary to fulfill the purposes
            for which it was collected, including compliance with legal, tax, or accounting
            requirements.
          </p>
        </section>

        <section className="privacy-section">
          <h2>9. Contact Us</h2>
          <p>
            If you have questions about this Privacy Policy or your data, please contact
            Château254 through the contact information on our website.
          </p>
        </section>
      </article>

      <footer className="privacy-footer">
        <p>
          Return to{' '}
          <a href="/terms" className="privacy-link">
            Terms &amp; Conditions
          </a>
          .
        </p>
      </footer>
    </main>
  );
};

export default Privacy;
