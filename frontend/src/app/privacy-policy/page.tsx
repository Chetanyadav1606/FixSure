import React from "react";
import { LegalPageLayout } from "@/components/LegalPageLayout";

export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout active="privacy" title="Privacy Policy">
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">1. Information We Collect</h2>
        <p className="mt-1.5">
          FixSure collects your full name, verified email address, Indian mobile number (+91), service address, and device repair details solely to authenticate your account, confirm appointments, dispatch technicians, and send order/warranty updates.
        </p>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">2. Device &amp; Personal Data Protection</h2>
        <p className="mt-1.5">
          During doorstep repairs, your device remains in your presence throughout the service. Technicians do not access personal files, photos, or applications; passcodes are only requested when post-repair hardware diagnostics (display, touch, audio, camera) must be tested under your supervision. We strongly recommend backing up your data before any hardware repair.
        </p>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">3. How We Use &amp; Share Information</h2>
        <ul className="mt-1.5 list-disc space-y-1 pl-5">
          <li>We do not sell, rent, or trade your personal information to third-party marketers.</li>
          <li>Assigned FixSure technicians receive only the name, phone number, and service address required to complete your active booking.</li>
          <li>First-party website analytics are anonymized and never record passwords, OTPs, or private form fields.</li>
        </ul>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">4. Security &amp; Contact</h2>
        <p className="mt-1.5">
          Passwords and verification codes are stored using cryptographic hashing, and sessions are protected over HTTPS. For privacy questions or data requests, email <strong>support@fixsure.in</strong>.
        </p>
      </section>
    </LegalPageLayout>
  );
}
