import type { Metadata } from 'next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ShieldCheck, AlertTriangle, EyeOff, Clock, UserX, HelpCircle } from 'lucide-react';

export const metadata: Metadata = { title: 'Safety Center' };

export default function SafetyPage() {
  return (
    <div className="container-page max-w-3xl py-10">
      <div className="mb-8 flex items-center gap-3">
        <span className="rounded-xl bg-brand-50 p-3 text-brand-700">
          <ShieldCheck size={28} />
        </span>
        <div>
          <h1 className="text-3xl font-bold">Safety Center</h1>
          <p className="text-slate-500">How Lost &amp; Found Network keeps the community safe.</p>
        </div>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle size={18} className="text-amber-500" /> General rules
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-inside list-disc space-y-2 text-sm text-slate-700">
              <li>Never share passwords, OTPs, financial information or sensitive personal data.</li>
              <li>Meet in a safe, public place (police stations often offer safe-exchange zones) when returning an item.</li>
              <li>Bring a friend when meeting a stranger, and tell someone where you are going.</li>
              <li>If something feels wrong, stop communicating and report the user immediately.</li>
              <li>Do not post exact home addresses or real-time location in public reports.</li>
            </ul>
          </CardContent>
        </Card>

        <Card id="anti-fraud">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HelpCircle size={18} className="text-brand-600" /> Preventing fake ownership claims
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-3 text-sm text-slate-700">
              If someone claims a found item is theirs, <strong>verify privately</strong> before handover.
              Ask questions only the real owner could answer:
            </p>
            <ul className="list-inside list-disc space-y-2 text-sm text-slate-700">
              <li>&quot;What unique sticker is on the back of the phone?&quot;</li>
              <li>&quot;What was inside the wallet?&quot;</li>
              <li>&quot;Which keychain was attached to the keys?&quot;</li>
              <li>&quot;What is the lock-screen wallpaper?&quot;</li>
            </ul>
            <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
              Keep identifying details out of your public report so they can be used for verification.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <EyeOff size={18} className="text-slate-600" /> Privacy protections you can rely on
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-inside list-disc space-y-2 text-sm text-slate-700">
              <li>Approximate locations only - coordinates are rounded to ~1 km before storage.</li>
              <li>Contact details (email/phone) are never shown publicly; use the in-app chat instead.</li>
              <li>Sensitive found items (documents, wallets, jewellery) get extra location masking.</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock size={18} className="text-blue-600" /> Temporary communication
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-700">
              Messages are intentionally temporary (auto-delete after 14 days). This is a privacy
              feature, not a bug - it reduces long-term data exposure for everyone.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserX size={18} className="text-red-600" /> Block &amp; report
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-700">
              Every listing and conversation includes <strong>Report</strong> and <strong>Block</strong> options.
              Blocked users cannot message you. Abuse reports are reviewed by moderators, and rate
              limiting plus spam detection protects the platform from mass-abuse.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
