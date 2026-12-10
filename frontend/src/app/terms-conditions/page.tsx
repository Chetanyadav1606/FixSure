import React from "react";
import { LegalPageLayout } from "@/components/LegalPageLayout";

export default function TermsConditionsPage() {
  return (
    <LegalPageLayout active="terms" title="Terms &amp; Conditions">
      <p className="text-xs font-semibold text-slate-500">Last Updated: November 2, 2024</p>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">1. Acceptance of Terms</h2>
        <p className="mt-1.5">
          By accessing and using FixSure&apos;s repair services, you accept and agree to be bound by the terms and provisions of this agreement. If you do not agree to abide by the above, please do not use this service.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">2. Service Description</h2>
        <p className="mt-1.5">
          FixSure provides professional repair services for electronic devices including smartphones, tablets, laptops, smartwatches, and other gadgets. All repairs are performed by certified technicians using quality parts:
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Screen and display repairs</li>
          <li>Battery replacement services</li>
          <li>Water damage recovery</li>
          <li>Hardware and software troubleshooting</li>
          <li>Component replacement and upgrades</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">3. Customer Responsibilities</h2>
        <p className="mt-1.5">Before submitting your device for repair, customers must:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Backup all important data as FixSure is not responsible for data loss</li>
          <li>Remove all SIM cards, memory cards, and personal accessories</li>
          <li>Disable all security features (Find My iPhone, Google Account Lock, etc.)</li>
          <li>Provide accurate information about the device issue</li>
          <li>Present valid ID proof and contact information</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">4. Payment Terms</h2>
        <p className="mt-1.5">
          All repair charges must be paid in full before the device is returned to the customer. FixSure accepts various payment methods including cash, credit/debit cards, UPI, and digital wallets. Prices quoted are subject to change based on diagnostic findings.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">5. Diagnostic Service</h2>
        <p className="mt-1.5">
          FixSure offers free diagnostic services to identify the issue with your device. If you choose not to proceed with the repair after diagnosis, there will be no repair charge. However, if the device requires disassembly for diagnosis or doorstep visit inspection is declined, a nominal service/visit fee may apply.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">6. Device Collection Policy</h2>
        <p className="mt-1.5">
          Repaired devices must be collected within 30 days of notification. After 30 days, a storage fee may apply. Devices not collected within 90 days may be considered abandoned and disposed of without further notice.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">7. Limitation of Liability</h2>
        <p className="mt-1.5">FixSure is not responsible for:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Any data loss during the repair process</li>
          <li>Damage caused by liquid, physical impact, or misuse</li>
          <li>Issues not related to the original repair</li>
          <li>Compatibility issues with third-party accessories or software</li>
          <li>Delays caused by parts availability or unforeseen circumstances</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">8. Intellectual Property</h2>
        <p className="mt-1.5">
          All FixSure content, trademarks, and data on this website are the property of FixSure. Unauthorized use or reproduction is strictly prohibited. All device manufacturer brand names and trademarks belong to their respective owners and are used strictly for device identification.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">9. Modifications</h2>
        <p className="mt-1.5">
          FixSure reserves the right to modify these terms at any time. Changes will be effective immediately upon posting on our website. Continued use of our services constitutes acceptance of modified terms.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">10. Contact Information</h2>
        <p className="mt-1.5">
          For any questions regarding these terms, please contact FixSure customer service through the contact page or visit our service center:
        </p>
        <div className="mt-2 rounded-xl border border-slate-200 bg-[#F9F8F6] p-4 text-xs text-slate-700">
          <p><strong>Business Name:</strong> FixSure</p>
          <p><strong>Primary Contact / Owner:</strong> Vishnu Khaire</p>
          <p><strong>Address:</strong> Building No. 414, Near Siddhesh Hotel, Group No. 7, Tagore Nagar, Vikhroli (East), Mumbai - 400083</p>
          <p><strong>Phone:</strong> +91 9152613559 · <strong>Email:</strong> support@fixsure.in</p>
        </div>
      </section>
    </LegalPageLayout>
  );
}
