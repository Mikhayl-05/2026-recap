import React, { Component, useCallback, useEffect, useState } from 'react';
import { LayoutGroup } from 'motion/react';
import { ArchiveProvider, useArchiveSession } from './hooks/useArchiveSession';
import { SiteHeader } from './components/layout/SiteHeader';
import { SiteFooter } from './components/layout/SiteFooter';
import { IntroPage } from './components/pages/IntroPage';
import { YearOverviewPage } from './components/pages/YearOverviewPage';
import { CalendarExplorerPage } from './components/pages/CalendarExplorerPage';
import { MonthlyReflectionPage } from './components/pages/MonthlyReflectionPage';
import { YearlyReflectionPage } from './components/pages/YearlyReflectionPage';
import { ShareStoryPage } from './components/pages/ShareStoryPage';
import { AdminAuthGate } from './components/admin/AdminAuthGate';
import { AdminShell } from './components/admin/AdminShell';
import { AdminDashboardPage } from './components/admin/AdminDashboardPage';
import { HybridStoryEditorPage } from './components/admin/HybridStoryEditorPage';
import { AdminCalendarManagerPage } from './components/admin/AdminCalendarManagerPage';
import { AdminReflectionsEditorPage } from './components/admin/AdminReflectionsEditorPage';
import { AdminMediaLibraryPage } from './components/admin/AdminMediaLibraryPage';
import { AdminSettingsBackupPage } from './components/admin/AdminSettingsBackupPage';
import {
  MotionProvider,
  ScrollProgressHairline,
  useMotionSettings,
} from './components/motion/MotionProvider';
import { EditorialCursor } from './components/motion/EditorialCursor';
import { PageTransitionShell } from './components/motion/PageTransitionShell';
import { syncClientRouteMeta } from './lib/seo/ogManager';

class AppErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#171916] text-[#F4F0E7] flex items-center justify-center p-8 text-center">
          <div className="max-w-md space-y-4">
            <h1 className="font-editorial text-3xl">Terjadi Kendala Tampilan</h1>
            <p className="text-sm text-[#A6A49B]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="border border-[#B99B69] text-[#B99B69] px-5 py-2 text-xs rounded-sm cursor-pointer"
            >
              Muat Ulang Arsip
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function RouterShell() {
  const { applyRouteDefaultTheme } = useArchiveSession();
  const { scrollToTop } = useMotionSettings();
  const [urlState, setUrlState] = useState(() => ({
    pathname: window.location.pathname,
    search: window.location.search,
  }));

  // Track whether intro should intercept '/' on a fresh browser session
  const [showInitialIntro, setShowInitialIntro] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return false;
    if (window.location.pathname !== '/') return false;
    try {
      return sessionStorage.getItem('tyil_intro_seen_2026') !== '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const onPopState = () => {
      setUrlState({ pathname: window.location.pathname, search: window.location.search });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback(
    (target: string) => {
      window.history.pushState({}, '', target);
      const parsed = new URL(target, window.location.origin);
      setUrlState({ pathname: parsed.pathname, search: parsed.search });
      scrollToTop();
    },
    [scrollToTop]
  );

  const { pathname, search } = urlState;
  const params = new URLSearchParams(search);

  // Mixed light-dark experience: dark on intro, share, and /the-year; light on overview/calendar/reflections/admin
  useEffect(() => {
    if (pathname === '/intro' || showInitialIntro || pathname === '/the-year' || pathname.startsWith('/s/')) {
      applyRouteDefaultTheme('dark');
    } else {
      applyRouteDefaultTheme('light');
    }
  }, [pathname, showInitialIntro, applyRouteDefaultTheme]);

  // Keep Open Graph, Twitter Card, Canonical, and JSON-LD synced across client SPA transitions
  useEffect(() => {
    syncClientRouteMeta({
      pathname: showInitialIntro ? '/intro' : pathname,
      searchParams: new URLSearchParams(search),
    });
  }, [pathname, search, showInitialIntro]);

  // Route: /intro or fresh session arrival on '/'
  if (pathname === '/intro' || showInitialIntro) {
    return (
      <IntroPage
        onEnterArchive={() => {
          setShowInitialIntro(false);
          if (pathname === '/intro') {
            navigate('/');
          }
        }}
      />
    );
  }

  // Route: /s/[token] (standalone isolated share link view, no public header)
  if (pathname.startsWith('/s/')) {
    const token = decodeURIComponent(pathname.slice('/s/'.length));
    return (
      <>
        <ScrollProgressHairline />
        <PageTransitionShell routeKey={pathname}>
          <ShareStoryPage token={token} onNavigate={navigate} />
        </PageTransitionShell>
      </>
    );
  }

  // Render public & admin routes inside editorial layout
  let pageContent: React.ReactNode = null;

  if (pathname === '/') {
    pageContent = <YearOverviewPage onNavigate={navigate} />;
  } else if (pathname === '/calendar') {
    const m = Number(params.get('month')) || 1;
    const d = params.get('date');
    const st = params.get('story');
    pageContent = (
      <CalendarExplorerPage
        initialMonth={m}
        initialDate={d}
        initialStorySlug={st}
        onNavigate={navigate}
      />
    );
  } else if (pathname.startsWith('/reflections/')) {
    const monthParam = Number(pathname.slice('/reflections/'.length)) || 1;
    pageContent = <MonthlyReflectionPage month={monthParam} onNavigate={navigate} />;
  } else if (pathname === '/the-year') {
    pageContent = <YearlyReflectionPage onNavigate={navigate} />;
  } else if (pathname.startsWith('/admin')) {
    let adminBody: React.ReactNode = <AdminDashboardPage onNavigate={navigate} />;
    if (pathname === '/admin/stories/new') {
      adminBody = <HybridStoryEditorPage storyId="new" onNavigate={navigate} />;
    } else if (pathname.startsWith('/admin/stories/')) {
      const id = pathname.slice('/admin/stories/'.length);
      adminBody = <HybridStoryEditorPage storyId={id} onNavigate={navigate} />;
    } else if (pathname === '/admin/calendar') {
      adminBody = <AdminCalendarManagerPage />;
    } else if (pathname === '/admin/reflections') {
      const tab = params.get('tab') === 'yearly' ? 'yearly' : 'monthly';
      adminBody = <AdminReflectionsEditorPage initialTab={tab} />;
    } else if (pathname === '/admin/media') {
      adminBody = <AdminMediaLibraryPage />;
    } else if (pathname === '/admin/settings') {
      adminBody = <AdminSettingsBackupPage />;
    }

    pageContent = (
      <AdminAuthGate>
        <AdminShell currentPath={pathname} onNavigate={navigate}>
          {adminBody}
        </AdminShell>
      </AdminAuthGate>
    );
  } else {
    // Fallback to Year Overview
    pageContent = <YearOverviewPage onNavigate={navigate} />;
  }

  const transitionKey = pathname.startsWith('/admin')
    ? pathname
    : pathname.startsWith('/reflections/')
    ? pathname
    : pathname;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <ScrollProgressHairline />
      <SiteHeader currentPath={pathname} onNavigate={navigate} />
      <main className="flex-1">
        <PageTransitionShell routeKey={transitionKey}>{pageContent}</PageTransitionShell>
      </main>
      <SiteFooter onNavigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <MotionProvider>
        <ArchiveProvider>
          <LayoutGroup>
            <EditorialCursor />
            <RouterShell />
          </LayoutGroup>
        </ArchiveProvider>
      </MotionProvider>
    </AppErrorBoundary>
  );
}
