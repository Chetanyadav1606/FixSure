import React from "react";
import { LegalPageLayout } from "@/components/LegalPageLayout";

export default function RefundPolicyPage() {
  return (
    <LegalPageLayout active="refund" title="Refund &amp; Cancellation Policy">
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">1. Free Booking Cancellation</h2>
        <p className="mt-1.5">
          You can cancel or reschedule your doorstep repair appointment directly from your FixSure Customer Dashboard at zero cost before the technician begins repair work.
        </p>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">2. Pay After Service Inspection</h2>
        <p className="mt-1.5">
          When Pay After Service is selected, you pay only after your repaired device is tested and verified in front of you. If a repair cannot be completed during doorstep inspection, no repair fee is charged.
        </p>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">3. Refund Eligibility &amp; Timelines</h2>
        <ul className="mt-1.5 list-disc space-y-1 pl-5">
          <li>Any approved refund for prepaid or disputed orders is processed back to the original payment method within 5–7 business days.</li>
          <li>If a replaced component exhibits a functional defect within the active warranty period, FixSure provides a free replacement or re-service under our Warranty Policy.</li>
        </ul>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">4. Support &amp; Refund Requests</h2>
        <p className="mt-1.5">
          For cancellation or refund assistance, contact <strong>FixSure</strong> at <strong>support@fixsure.in</strong> or <strong>+91 9152613559</strong> with your booking reference code.
        </p>
      </section>
    </LegalPageLayout>
  );
}
