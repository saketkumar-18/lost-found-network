import type { Metadata } from 'next';
import ReportForm from '@/components/ReportForm';

export const metadata: Metadata = { title: 'Report a Lost Item' };

export default function ReportLostPage() {
  return (
    <div className="container-page py-10">
      <ReportForm kind="lost" />
    </div>
  );
}
