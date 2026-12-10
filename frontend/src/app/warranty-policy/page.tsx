import React from "react";
import { LegalPageLayout } from "@/components/LegalPageLayout";

const WARRANTY_PERIODS = [
  { service: "Screen Replacement", period: "90 Days" },
  { service: "Battery Replacement", period: "90 Days" },
  { service: "Charging Port Repair", period: "30 Days" },
  { service: "Flex Cable / Hinge Repair", period: "30 Days" },
  { service: "Motherboard Related Repair checking warranty", period: "07 Days" },
];

export default function WarrantyPolicyPage() {
  return (
    <LegalPageLayout active="warranty" title="Warranty Policy">
      <p className="text-xs font-semibold text-slate-500">Last Updated: November 2, 2024</p>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">1. Warranty Covered On Screen Replacement</h2>
        <p className="mt-1.5">
          All repairs performed by FixSure&apos;s certified technicians are covered by a comprehensive 90-day warranty from the date of service completion. This warranty covers:
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Touch Automatically Working</li>
          <li>Touch Not Working</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">2. Warranty Period</h2>
        <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#080F1C] text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Service Type</th>
                <th className="px-4 py-3 font-semibold">Warranty Period</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {WARRANTY_PERIODS.map((row) => (
                <tr key={row.service} className="hover:bg-[#F9F8F6]">
                  <td className="px-4 py-3 text-slate-800">{row.service}</td>
                  <td className="px-4 py-3 font-semibold text-navy-900">{row.period}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">3. What&apos;s NOT Covered</h2>
        <p className="mt-1.5">The warranty does not cover damage caused by:</p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>Any type of damages, blank screen, any types of lines, any types of spots, colour spreading &amp; flickering on screen not covered in warranty.</li>
          <li>We do not cover any type of accidental damage, and our warranty is invalid in all such circumstances. The warranty does not cover either indirect or direct harm or damage caused by accidents.</li>
          <li>Any display problems that occur without user intervention and are connected to screen quality, notably visible lines and blank screens.</li>
          <li>White, green, yellow, or discolored display issues, physical damage, or liquid damage are not covered under warranty.</li>
          <li>Excessive or serious damage to the device or screen, where there is a likelihood that internal components have been harmed. Significant visible damage may cause internal components to be harmed, resulting in screen or other system issues. Any part replacement for which such damage is reported at the time of order fulfillment is not covered by the warranty. As any component damage/malfunction would become evident after disassembling and reassembling the device, FixSure or any of its representatives would not be accountable or liable for these issues.</li>
          <li>Mishandling that causes the frame to bend, twist, or break. Repeated mistreatment of the screen, such as a forceful push, may cause discoloration or lines on the display.</li>
          <li>Subsequent drops, whether accidental or intentional.</li>
          <li>Water-caused damage to the device.</li>
          <li>Internal hardware tampering or altering.</li>
          <li>Damage caused by attempted client self-repairs.</li>
          <li>Issues with software unrelated to the repair.</li>
          <li>Devices that have been jailbroken.</li>
          <li>Damages that are unrelated to the original repairs.</li>
          <li>Any data loss that occurs as a consequence of the repair (we urge customers to take a backup of their data before the repair service).</li>
          <li>In case the device is transferred or sold to another user, the second-hand user will not be entitled to the warranty.</li>
          <li>Warranty on battery is NOT valid in case of excessive charging, battery swell, overnight charging, or use of non-OEM charging cables/adapters.</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">4. Claiming Warranty</h2>
        <p className="mt-1.5">To claim warranty service:</p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>
            To avail warranty, the customer needs to send a short video and photos of the phone along with the problem faced and the invoice to <strong>support@fixsure.in</strong>. After providing the necessary details, you will receive warranty service if all prerequisites are fulfilled.
          </li>
          <li>FixSure provides a warranty on repairs performed by us. The warranty period is specified in your invoice and depends on the parts used.</li>
          <li>Our team generally resolves an issue within 24 hours to 72 hours from the moment you send us a query.</li>
          <li>Warranty can be availed in FixSure serviceable territories only.</li>
          <li><strong>Important Note:</strong> To prevent any loss of data, customers are advised to back up all data prior to any repair attempt.</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">5. Warranty Process</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><strong>Report Issue:</strong> Contact us or visit our service center with your device and repair invoice.</li>
          <li><strong>Diagnostic Check:</strong> Our technicians will examine the device to verify warranty eligibility.</li>
          <li><strong>Approval:</strong> If the issue is covered under warranty, we will proceed with the repair at no cost.</li>
          <li><strong>Repair:</strong> The same or similar issue will be fixed using quality parts.</li>
          <li><strong>Testing:</strong> Thorough quality testing before returning the device.</li>
          <li><strong>Return:</strong> Device returned with remaining warranty coverage for the repaired component.</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">6. Genuine Parts Guarantee</h2>
        <p className="mt-1.5">
          FixSure uses high-quality OEM (Original Equipment Manufacturer) or premium-grade replacement parts. All parts are tested before installation.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">7. Out-of-Warranty Service</h2>
        <p className="mt-1.5">If your device issue is not covered under warranty, FixSure offers:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Discounted repair rates for returning customers</li>
          <li>Free diagnostic service to identify the problem</li>
          <li>Transparent pricing with no hidden charges</li>
          <li>New warranty coverage for the additional repair</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">8. Service &amp; Visit Charges</h2>
        <p className="mt-1.5 font-semibold text-navy-900">
          Minimum Service / Visit Charges of Rs. 499/- must be paid in case of denial of repair, if the job is not completed due to customer refusal, or if the estimated cost is not approved after doorstep visit.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">9. Replace Faulty Parts</h2>
        <p className="mt-1.5">
          Replaced faulty parts must be submitted to our technician after repair service of your device; otherwise, warranty will not be covered.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">10. Dispute Resolution</h2>
        <p className="mt-1.5">
          In case of any warranty disputes, please contact our customer service team. We are committed to resolving all issues fairly and professionally. If needed, you may escalate the matter to our management team (<strong>Vishnu Khaire</strong>, <strong>+91 9152613559</strong>) for review.
        </p>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">11. Important Notes</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Keep your repair invoice safe as it serves as proof of warranty.</li>
          <li>Warranty coverage begins from the date of service completion.</li>
          <li>Multiple repairs of the same issue will be covered under a single warranty period.</li>
          <li>FixSure reserves the right to replace instead of repair if deemed necessary.</li>
          <li>Warranty terms may vary for specific promotional offers.</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-lg font-bold text-navy-900">12. Contact for Warranty Support</h2>
        <p className="mt-1.5">
          For warranty claims or questions, visit our service center during business hours (Building No. 414, Near Siddhesh Hotel, Group No. 7, Tagore Nagar, Vikhroli (East), Mumbai - 400083) or contact FixSure support at <strong>+91 9152613559</strong> / <strong>support@fixsure.in</strong>.
        </p>
      </section>
    </LegalPageLayout>
  );
}
