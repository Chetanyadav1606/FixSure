import React from "react";
import { LegalPageLayout } from "@/components/LegalPageLayout";

export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout active="privacy" title="Privacy Policy">
      <p className="text-xs font-semibold text-slate-500">Last Updated: November 2, 2024</p>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">1. Introduction</h2>
        <p className="mt-1.5">
          FixSure is committed to protecting your privacy and ensuring the security of your personal information. This Privacy Policy explains how we collect, use, and safeguard your data when you use our repair services.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">2. Information We Collect</h2>
        <p className="mt-1.5">We collect various types of information to provide and improve our services:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><strong>Personal Information:</strong> Name, email address, phone number, and physical address</li>
          <li><strong>Device Information:</strong> Device model, IMEI/serial number, operating system, and issue description</li>
          <li><strong>Payment Information:</strong> Billing details and transaction records (processed securely)</li>
          <li><strong>Service Records:</strong> Repair history, warranty information, and service preferences</li>
          <li><strong>Communication Data:</strong> Customer service interactions, feedback, and support tickets</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">3. How We Use Your Information</h2>
        <p className="mt-1.5">Your information is used for the following purposes:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Processing and completing repair services</li>
          <li>Communicating repair status and service updates</li>
          <li>Maintaining service records and warranty information</li>
          <li>Processing payments and generating invoices</li>
          <li>Improving our services and customer experience</li>
          <li>Sending promotional offers and service reminders (with consent)</li>
          <li>Complying with legal obligations and regulatory requirements</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">4. Data Security</h2>
        <p className="mt-1.5">FixSure implements industry-standard security measures to protect your personal information:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Encrypted data transmission and storage</li>
          <li>Secure payment processing through certified gateways</li>
          <li>Limited access to personal data by authorized personnel only</li>
          <li>Regular security audits and system updates</li>
          <li>Physical security measures at our service centers</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">5. Device Data Privacy</h2>
        <p className="mt-1.5">We understand the sensitive nature of data on your devices. FixSure technicians are trained to:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Access only necessary areas of your device for repair purposes</li>
          <li>Not browse, copy, or share any personal data</li>
          <li>Respect your privacy throughout the repair process</li>
          <li>Delete all temporary data created during diagnostics</li>
        </ul>
        <p className="mt-2 font-semibold text-navy-900">
          Important: We strongly recommend backing up your data before repair, as we cannot guarantee data preservation during the repair process.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">6. Third-Party Sharing</h2>
        <p className="mt-1.5">We do not sell, trade, or rent your personal information to third parties. We may share limited information with:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Payment processors for transaction completion</li>
          <li>Logistics/pickup partners for device pickup and delivery</li>
          <li>Parts suppliers for warranty claims (device info only)</li>
          <li>Legal authorities when required by law</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">7. Cookies and Tracking</h2>
        <p className="mt-1.5">
          Our website uses essential cookies for login sessions and security, plus optional first-party analytics (with your consent via our Cookie Preferences banner) to enhance user experience and analyze site traffic. We use cookies for:
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Maintaining user sessions and preferences</li>
          <li>Analyzing website usage and performance</li>
          <li>Improving booking reliability and service quality</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">8. Your Rights</h2>
        <p className="mt-1.5">You have the right to:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Access your personal information we hold</li>
          <li>Request correction of inaccurate data</li>
          <li>Request deletion of your personal information</li>
          <li>Opt-out of marketing communications</li>
          <li>Withdraw consent for data processing</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">9. Data Retention</h2>
        <p className="mt-1.5">
          We retain your personal information for as long as necessary to provide services and comply with legal obligations. Service records are typically maintained for 3–5 years for warranty and support purposes.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">10. Children&apos;s Privacy</h2>
        <p className="mt-1.5">
          Our services are not intended for children under 18. We do not knowingly collect personal information from minors without parental consent.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">11. Contact Us &amp; Grievance Officer</h2>
        <p className="mt-1.5">
          For any privacy-related questions or to exercise your rights, please contact our Grievance / Data Protection Officer through our contact page or email us at <strong>support@fixsure.in</strong>.
        </p>
        <div className="mt-3 rounded-xl border border-slate-200 bg-[#F9F8F6] p-4 text-xs text-slate-700">
          <p className="font-bold text-navy-900">Legal Entity &amp; Grievance Officer (India E-Commerce &amp; IT Rules)</p>
          <p className="mt-1">Business Name: <strong>FixSure</strong></p>
          <p>Grievance Officer: <strong>Vishnu Khaire</strong> · Phone: <strong>+91 9152613559</strong> · Email: <strong>support@fixsure.in</strong></p>
          <p>Registered Address: Building No. 414, Near Siddhesh Hotel, Group No. 7, Tagore Nagar, Vikhroli (East), Mumbai - 400083</p>
          <p className="mt-1 text-slate-500">Complaints are acknowledged within 48 hours and resolved within 30 days.</p>
        </div>
      </section>
    </LegalPageLayout>
  );
}
