import React from "react";
import { LegalPageLayout } from "@/components/LegalPageLayout";

export default function WarrantyPolicyPage() {
  return (
    <LegalPageLayout active="warranty" title="FixSure Service Warranty Policy">
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">1. 90-Day Service &amp; Replacement Part Warranty</h2>
        <p className="mt-1.5">
          FixSure provides up to a 90-day warranty on eligible replacement parts (such as displays, batteries, charging ports, and camera modules) and the associated repair workmanship, unless a different duration (e.g., 30 or 60 days) is explicitly displayed for a specific repair service prior to booking and recorded on your itemized booking invoice.
        </p>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">2. What Is Covered</h2>
        <ul className="mt-1.5 list-disc space-y-1 pl-5">
          <li>Manufacturing or functional defects in the specific component replaced by FixSure.</li>
          <li>Touch sensitivity, display dead pixels, backlight failure, or battery swelling/retention issues directly tied to the replaced part within the active warranty window.</li>
          <li>Workmanship defects resulting from the installation performed under your verified booking code.</li>
          <li>Free re-service or replacement of the covered part at no additional labor or part cost when approved under warranty.</li>
        </ul>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">3. Exclusions &amp; Void Conditions</h2>
        <ul className="mt-1.5 list-disc space-y-1 pl-5">
          <li>Physical impact, accidental drops, pressure cracks, or bent frames occurring after the repair is completed and handed over.</li>
          <li>Liquid, moisture, or water ingress occurring after service completion (or pre-existing corrosion on motherboard/water-damaged devices).</li>
          <li>Devices opened, modified, or serviced by any unauthorized third-party technician after FixSure&apos;s repair.</li>
          <li>Software, OS update, or unrelated hardware issues not part of the original repair order.</li>
          <li>Note: Opening a device for component replacement may affect factory water-resistance seals.</li>
        </ul>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">4. How to Claim Warranty</h2>
        <p className="mt-1.5">
          Submit a warranty claim directly from your FixSure Customer Dashboard using your booking code, or contact support at <strong>support@fixsure.in</strong> / <strong>+91 9152613559</strong>. Our team will verify the warranty period and schedule a follow-up inspection.
        </p>
      </section>
    </LegalPageLayout>
  );
}
