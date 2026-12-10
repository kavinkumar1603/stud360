'use client';
import React, { useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { LoginPage } from '@/components/auth/LoginPage';
import LiquidWaveSpinner from '@/components/ui/spinner-10';
import { useRouter } from 'next/navigation';

export default function Home() {
  const { isAuthenticated, isInitializing, role, currentStudent } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (!isInitializing && isAuthenticated) {
      if (role === 'STUDENT' && currentStudent?.roll_no) {
        router.push(`/${currentStudent.roll_no.toLowerCase()}`);
      } else if (role === 'ADVISOR') {
        router.push('/advisor');
      }
    }
  }, [isInitializing, isAuthenticated, role, currentStudent, router]);

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <LiquidWaveSpinner size="md" />
      </div>
    );
  }

  // If not authenticated, or waiting for redirect, show login page
  return <LoginPage />;
}
