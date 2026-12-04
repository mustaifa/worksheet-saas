import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata = { title: "Terms of Service" };

export default function Terms() {
  return (
    <main>
      <Navbar />
      <section className="max-w-2xl mx-auto px-6 py-16">
        <h1 className="text-3xl font-bold">Terms of Service</h1>
        <p className="text-sm text-slate-500 mt-2">Last updated: December 4, 2026</p>

        <div className="prose prose-slate mt-6 text-slate-700 space-y-5 leading-relaxed text-sm">
          <div>
            <h2 className="font-semibold text-slate-900 text-base">1. Acceptance of terms</h2>
            <p>By creating an account or using Practice Sheet ("the Service"), you agree to these Terms of Service.</p>
          </div>
          <div>
            <h2 className="font-semibold text-slate-900 text-base">2. Accounts</h2>
            <p>You must provide accurate information when creating an account. You are responsible for keeping your password secure and for all activity under your account.</p>
          </div>
          <div>
            <h2 className="font-semibold text-slate-900 text-base">3. Who can create an account</h2>
            <p>The Service is intended to be used by adults (teachers, parents, and other educators) on behalf of students. We do not knowingly collect personal information directly from children under 13. If you believe a child has created an account without appropriate consent, contact us and we will remove it.</p>
          </div>
          <div>
            <h2 className="font-semibold text-slate-900 text-base">4. Free trial and subscriptions</h2>
            <p>New accounts receive a free trial period, after which continued access requires an active paid subscription (monthly or yearly, as selected). Subscriptions renew automatically until cancelled. You can cancel anytime from your account's billing portal; cancellation takes effect at the end of the current billing period.</p>
            <p><strong>Aethel Bloom is free.</strong> Bloom (aethelsystems.com/bloom) is not part of the free trial or any paid subscription: you can use it with a free account, without a card. If that ever changes, we will tell you well in advance, and the routines you have made stay yours.</p>
          </div>
          <div>
            <h2 className="font-semibold text-slate-900 text-base">5. Refunds</h2>
            <p>We're an early-stage service, and at this time all subscription charges are final — we do not offer refunds. You can cancel anytime to stop future billing; cancellation takes effect at the end of your current billing period, and you'll keep access until then. If something went wrong on our end (a billing error, a duplicate charge), <a href="/contact" className="underline">contact us</a> and we'll sort it out.</p>
          </div>
          <div>
            <h2 className="font-semibold text-slate-900 text-base">6. Acceptable use</h2>
            <p>You agree not to misuse the Service — including attempting to circumvent access controls, reselling generated content commercially without permission, or using the Service for any unlawful purpose.</p>
          </div>
          <div>
            <h2 className="font-semibold text-slate-900 text-base">7. Content accuracy</h2>
            <p>We take care to generate accurate worksheet content and verified answer keys, but the Service is provided without warranty of any kind. Always have a qualified educator review material before formal use.</p>
          </div>
          <div>
            <h2 className="font-semibold text-slate-900 text-base">8. Limitation of liability</h2>
            <p>To the maximum extent permitted by law, Practice Sheet is not liable for indirect, incidental, or consequential damages arising from use of the Service.</p>
          </div>
          <div>
            <h2 className="font-semibold text-slate-900 text-base">9. Changes</h2>
            <p>We may update these terms from time to time. Continued use of the Service after changes constitutes acceptance of the new terms.</p>
          </div>
          <div>
            <h2 className="font-semibold text-slate-900 text-base">10. Contact</h2>
            <p>Questions about these terms: see our <a href="/contact" className="underline">Contact page</a>.</p>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}
