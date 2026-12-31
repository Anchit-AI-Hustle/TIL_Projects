import React, { Suspense } from 'react';
import { MarketsOS } from '@/components/MarketsOS';

export default function EtMarketsOsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading ET Markets OS...</div>}>
      <MarketsOS />
    </Suspense>
  );
}
