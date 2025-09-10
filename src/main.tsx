import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { LanguageProvider } from '@/contexts/LanguageContext'
import { initializeFirstTimeOptimizations } from '@/utils/firstTimeOptimization'
import App from './App.tsx'
import './index.css'

// Initialize first-time visitor optimizations immediately
initializeFirstTimeOptimizations();

// Preload critical resources for faster perceived performance
const link = document.createElement('link');
link.rel = 'preload';
link.href = '/lovable-uploads/37113836-2e6c-48e8-ae86-26f6bf34a086.png';
link.as = 'image';
document.head.appendChild(link);

// Create a client with ultra-aggressive performance optimizations
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1 * 60 * 1000, // 1 minute - fresh data for bookings
      gcTime: 30 * 60 * 1000, // 30 minutes - extended cache retention
      retry: 1, // Fast failure for better UX
      refetchOnWindowFocus: false,
      refetchOnReconnect: false, // Don't refetch on reconnect for faster perceived performance
      retryOnMount: false,
      refetchInterval: false,
      refetchIntervalInBackground: false,
      networkMode: 'online',
      // Enable parallel queries by default
      notifyOnChangeProps: ['data', 'error'],
    },
    mutations: {
      retry: 2,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      networkMode: 'online',
    },
  },
})

createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </QueryClientProvider>
)