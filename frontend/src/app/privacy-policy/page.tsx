import React from "react";
import { LegalPageLayout } from "@/components/LegalPageLayout";

export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout active="privacy" title="Privacy Policy">
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">1. Information We Collect</h2>
        <p className="mt-1.5">
          FixSure collects your mobile number, name, service address, and device repair details solely to schedule, verify, and fulfill your repair appointment.
        </p>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">2. Data Protection & Access</h2>
        <p className="mt-1.5">
          Customer records are accessible only to authorized personnel. Assigned technicians receive only the address and contact details required to complete your active service visit.
        </p>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">3. Device Privacy</h2>
        <p className="mt-1.5">
          During doorstep repairs, your device remains in your presence. We recommend backing up personal data prior to any hardware service.
        </p>
      </section>
    </LegalPageLayout>
  );
}
