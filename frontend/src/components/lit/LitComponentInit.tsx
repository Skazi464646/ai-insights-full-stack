'use client';

import { useEffect } from 'react';

export default function LitComponentInit() {
  useEffect(() => {
    // Dynamic import to ensure this only runs on the client
    import('./client-init');
  }, []);

  return null;
}