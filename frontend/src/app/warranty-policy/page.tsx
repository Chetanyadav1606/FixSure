import React from "react";
import { LegalPageLayout } from "@/components/LegalPageLayout";

export default function WarrantyPolicyPage() {
  return (
    <LegalPageLayout active="warranty" title="FixSure Service Warranty Policy">
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">1. Issue-Specific Coverage</h2>
        <p className="mt-1.5">
          Each repair service displays its applicable service warranty duration (for example, 30, 60, or 90 days) prior to booking and on your itemized booking receipt.
        </p>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">2. What Is Covered</h2>
        <p className="mt-1.5">
          Warranty covers functional defects in the specific part replaced or workmanship performed under that booking reference.
        </p>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">3. Exclusions</h2>
        <p className="mt-1.5">
          Physical impact damage, liquid ingress after service, or third-party tampering after completion are not covered under service warranty.
        </p>
      </section>
    </LegalPageLayout>
  );
}
