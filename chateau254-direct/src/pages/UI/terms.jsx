import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiFileText } from 'react-icons/fi';
import './styles/terms.css';

const Terms = () => {
  const navigate = useNavigate();

  return (
    <main className="terms-page">
      <header className="terms-header">
        <button className="terms-back" type="button" onClick={() => navigate(-1)}>
          <FiArrowLeft /> Back
        </button>
        <div className="terms-icon-wrap">
          <FiFileText className="terms-icon" />
        </div>
        <h1>Terms &amp; Conditions</h1>
        <p className="terms-eyebrow">Last updated: December 2026</p>
      </header>

      <article className="terms-body">
        <section className="terms-section">
          <h2>1. Acceptance of Terms</h2>
          <p>
            By accessing or using Château254&rsquo;s website and placing orders through our
            platform, you agree to be bound by these Terms &amp; Conditions. If you do not
            agree, please discontinue use of the site.
          </p>
        </section>

        <section className="terms-section">
          <h2>2. Orders</h2>
          <p>
            All orders placed through this website are subject to availability and acceptance by
            Château254. We reserve the right to decline or cancel any order at our discretion.
            Order confirmation does not constitute acceptance; final acceptance occurs when we
            confirm preparation of your order.
          </p>
        </section>

        <section className="terms-section">
          <h2>3. Age Requirement for Wine</h2>
          <p>
            Wine products available on Château254 are restricted to customers who meet the age
            parameter of twenty-one (21) years or older. By ordering wine, you confirm that you
            meet the required age parameter and may be asked to provide proof of age at delivery
            or collection. Orders containing wine may not be fulfilled if the age requirement is
            not satisfied.
          </p>
        </section>

        <section className="terms-section">
          <h2>4. Pricing and Payment</h2>
          <p>
            All prices are listed in Kenyan Shillings (KES) and are inclusive of applicable taxes
            unless otherwise stated. Prices may change at any time without prior notice. Payment
            is arranged directly with our team via WhatsApp after your order is saved; no payment
            is taken online through this site.
          </p>
        </section>

        <section className="terms-section">
          <h2>5. Delivery and Collection</h2>
          <p>
            Delivery is available within our service areas with estimated delivery times provided
            at checkout. Alternatively, you may choose to collect your order from Château254.
            Delivery times are estimates and may vary due to traffic, availability, or other
            circumstances beyond our control.
          </p>
        </section>

        <section className="terms-section">
          <h2>6. Conduct</h2>
          <p>
            You agree not to misuse our services, including placing fraudulent orders, providing
            false information, or interfering with the operation of the site. We may suspend or
            terminate access for violations.
          </p>
        </section>

        <section className="terms-section">
          <h2>7. Limitation of Liability</h2>
          <p>
            Château254 is not liable for indirect, incidental, or consequential damages arising
            from your use of the site or any order placed through it. Our liability is limited to
            the value of the order in question.
          </p>
        </section>

        <section className="terms-section">
          <h2>8. Governing Law</h2>
          <p>
            These terms are governed by the laws of Kenya. Any disputes will be resolved in the
            courts of Kenya.
          </p>
        </section>

        <section className="terms-section">
          <h2>9. Changes to These Terms</h2>
          <p>
            We may update these Terms &amp; Conditions from time to time. Continued use of the
            site after changes are posted constitutes acceptance of the revised terms.
          </p>
        </section>
      </article>

      <footer className="terms-footer">
        <p>
          Have questions? Contact Château254 or view our{' '}
          <a href="/privacy" className="terms-link">
            Privacy Policy
          </a>
          .
        </p>
      </footer>
    </main>
  );
};

export default Terms;
