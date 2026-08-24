import type { Metadata } from 'next';
import ReportForm from '@/components/ReportForm';

export const metadata: Metadata = { title: 'Report a Found Item' };

export default function ReportFoundPage() {
  return (
    <div className="container-page py-10">
      <ReportForm kind="found" />
    </div>
  );
}
