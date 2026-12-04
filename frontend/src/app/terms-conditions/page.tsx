import React from "react";
import { LegalPageLayout } from "@/components/LegalPageLayout";

export default function TermsConditionsPage() {
  return (
    <LegalPageLayout active="terms" title="Terms & Conditions">
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">1. Service Scope & Estimates</h2>
        <p className="mt-1.5">
          Displayed INR prices reflect standard model-specific repair estimates. If additional internal damage is discovered during inspection, your technician will inform you before proceeding.
        </p>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">2. Appointments & Cancellations</h2>
        <p className="mt-1.5">
          You may cancel an upcoming booking from your Customer Dashboard before repair work commences.
        </p>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">3. Independent Service Disclaimer</h2>
        <p className="mt-1.5">
          FixSure is an independent third-party device repair service. Brand names and trademarks are used strictly to identify compatible devices.
        </p>
      </section>
    </LegalPageLayout>
  );
}
