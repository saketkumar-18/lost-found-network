import type { Metadata } from 'next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Privacy Policy' };

export default function PrivacyPage() {
  return (
    <div className="container-page max-w-3xl space-y-6 py-10">
      <h1 className="text-3xl font-bold">Privacy Policy</h1>
      <p className="text-slate-600">
        This is an honest description of what this platform stores and why. We do not claim
        &quot;100% anonymity&quot; - no real system can. We describe the actual technical
        limitations below.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>What we collect (data minimization)</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-700">
          <ul className="list-inside list-disc space-y-2">
            <li>
              <strong>Account:</strong> email, display name, salted password hash. No phone number, no
              real name required.
            </li>
            <li>
              <strong>Reports:</strong> title, description, category, approximate location
              (coordinates rounded to ~1 km), approximate date, optional compressed photo (EXIF/GPS
              stripped).
            </li>
            <li>
              <strong>Messages:</strong> conversation text, kept at most 14 days.
            </li>
            <li>
              <strong>Sessions:</strong> hashed tokens, user-agent, IP (for security and rate limiting).
            </li>
            <li>
              <strong>Abuse reports:</strong> reporter ID, reason and details - needed to moderate.
            </li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>What we do NOT collect</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-700">
          <ul className="list-inside list-disc space-y-2">
            <li>No exact GPS traces or location history.</li>
            <li>No advertising profiles, no third-party ad trackers, no analytics beacons.</li>
            <li>No contact lists, no browsing history.</li>
            <li>No sale or sharing of personal data with third parties.</li>
          </ul>
        </CardContent>
      </Card>

      <Card id="retention">
        <CardHeader>
          <CardTitle>Data retention schedule</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-700">
          <ul className="list-inside list-disc space-y-2">
            <li>Chat messages: auto-deleted after 14 days (configurable).</li>
            <li>Notifications: deleted after 30 days.</li>
            <li>Reports: expire after 60 days of inactivity; sweep removes expired data.</li>
            <li>Sessions: expire after 72 hours (configurable).</li>
            <li>Account deletion: immediate removal of personal data on request.</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Location privacy</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-700">
          <p>
            When you report an item or use &quot;nearby&quot; discovery, we round your coordinates to
            roughly a 1 km grid before saving anything. Public pages and the map only ever show these
            rounded coordinates. Your browser&apos;s precise position is never transmitted to other
            users.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Technical limitations (honest disclosure)</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-700">
          <ul className="list-inside list-disc space-y-2">
            <li>
              Account-based identity means moderators can link reports to an email if required for
              safety/abuse handling.
            </li>
            <li>
              IP addresses are temporarily processed for rate limiting and security; this is standard
              for any web service.
            </li>
            <li>
              Deleted conversation metadata may persist briefly in backups depending on hosting
              provider policies.
            </li>
            <li>
              Browser push notifications (if enabled) pass through the browser vendor&apos;s push
              service.
            </li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your rights</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-700">
          <ul className="list-inside list-disc space-y-2">
            <li>Browse, search and view the map without any account.</li>
            <li>Delete your account at any time from your profile page.</li>
            <li>Block users; leave any conversation.</li>
            <li>Request moderation review of any listing.</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
