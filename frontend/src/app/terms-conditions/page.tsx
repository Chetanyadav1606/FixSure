import React from "react";
import { LegalPageLayout } from "@/components/LegalPageLayout";

export default function TermsConditionsPage() {
  return (
    <LegalPageLayout active="terms" title="Terms &amp; Conditions">
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">1. Service Scope &amp; Transparent Pricing</h2>
        <p className="mt-1.5">
          FixSure provides doorstep and pick-and-drop repair services for smartphones, tablets, laptops, and smartwatches across supported Indian service areas. Prices displayed on the website are upfront INR estimates for the selected model and repair service with no hidden doorstep visit charges. If additional internal damage is discovered during inspection, the technician will inform you and obtain your approval before proceeding.
        </p>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">2. Appointments, Cancellations &amp; Payment</h2>
        <ul className="mt-1.5 list-disc space-y-1 pl-5">
          <li>You may reschedule or cancel an upcoming booking from your Customer Dashboard before repair work commences.</li>
          <li>When Pay After Service is selected, payment is collected only after the repair is completed and tested in front of you.</li>
          <li>Any approved refunds for prepaid or disputed orders are processed back to the original payment method and logged against your booking reference.</li>
        </ul>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">3. Device Condition &amp; Data Responsibility</h2>
        <p className="mt-1.5">
          Customers are advised to maintain a full backup of device data prior to service. FixSure is not responsible for pre-existing software corruption, carrier locks, or data loss on devices with severe liquid or motherboard damage.
        </p>
      </section>
      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">4. Independent Service &amp; Trademark Disclaimer</h2>
        <p className="mt-1.5">
          FixSure is an independent device repair provider and is not an authorized service center of Apple, Samsung, OnePlus, Xiaomi, Dell, HP, or any other manufacturer unless explicitly stated. All brand names, model names, and trademarks belong to their respective owners and are used strictly for device identification and repair compatibility.
        </p>
      </section>
    </LegalPageLayout>
  );
}
