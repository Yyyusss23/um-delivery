'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/AuthProvider';
import { LoadingState } from '@/components/states/UIStates';

export default function HomePage() {
  const router = useRouter();
  const { user, isLoading, isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated) {
        router.replace('/login');
      } else if (user) {
        switch (user.role) {
          case 'admin':
            router.replace('/dashboard');
            break;
          case 'rider':
            router.replace('/rider/dashboard');
            break;
          case 'student':
            router.replace('/student/orders');
            break;
          default:
            router.replace('/login');
        }
      }
    }
  }, [isLoading, isAuthenticated, user, router]);

  return <LoadingState />;
}
