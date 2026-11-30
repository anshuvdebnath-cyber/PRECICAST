import React, { useState, useCallback, Component } from 'react';
import RefractedGlassBackground from './components/RefractedGlassBackground';
import FloatingNavbar from './components/FloatingNavbar';
import LiveForecastHero from './components/LiveForecastHero';
import BengalMapExplorer from './components/BengalMapExplorer';
import UpcomingWeatherReports from './components/UpcomingWeatherReports';
import WhatIfSimulator from './components/WhatIfSimulator';
import HistoricalAnalytics from './components/HistoricalAnalytics';
import ModelPerformance from './components/ModelPerformance';
import HairlineNewsletterFooter from './components/HairlineNewsletterFooter';
import BottomRightToast from './components/BottomRightToast';

class TabErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Tab Error Caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div data-glass-panel className="hairline-panel p-8 text-center my-6">
          <h3 className="font-display font-bold text-red-600 text-xl mb-2">
            Visualizer Recovery Notice
          </h3>
          <p className="text-xs font-mono crisp-subink mb-4">
            {this.state.error?.message || 'A rendering exception occurred while computing chart coordinates.'}
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="hairline-btn"
          >
            Reset Section
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('forecast');
  const [selectedArea, setSelectedArea] = useState({
    lat: 22.57,
    lon: 88.36,
    name: 'Kolkata Metropolitan Area',
    zone: 'Lower Gangetic Urban Basin',
    isCustomPin: false,
  });

  const [toasts, setToasts] = useState([]);

  const pushToast = useCallback((toastInput) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => {
      // Deduplicate identical titles to prevent spam during retries
      const filtered = prev.filter((item) => item.title !== toastInput.title);
      return [...filtered.slice(-2), { id, ...toastInput }];
    });
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  return (
    <div className="relative min-h-screen flex flex-col justify-between selection:bg-cobalt-600 selection:text-white">
      {/* 1. Fullscreen Continuous WebGL Refraction Background Canvas */}
      <RefractedGlassBackground />

      {/* 2. Architectural Hairline Outer Frame Rails */}
      <div className="fixed inset-y-0 left-2 sm:left-4 w-px bg-ink-950/15 pointer-events-none z-20 hidden 2xl:block" />
      <div className="fixed inset-y-0 right-2 sm:right-4 w-px bg-ink-950/15 pointer-events-none z-20 hidden 2xl:block" />

      {/* 3. Smooth Bottom-Right Popup Notification Stack */}
      <BottomRightToast toasts={toasts} onDismiss={dismissToast} />

      {/* 4. Main Application Shell */}
      <div className="relative z-10 min-h-screen flex flex-col justify-between w-full max-w-[1400px] mx-auto px-4 sm:px-8 xl:px-10">
        {/* Top Command Bar & Single-Row Tab Navigation */}
        <FloatingNavbar activeTab={activeTab} setActiveTab={setActiveTab} />

        {/* Tab Viewport */}
        <main key={activeTab} className="tab-view flex-1 py-6">
          <TabErrorBoundary key={activeTab}>
            {activeTab === 'forecast' && <LiveForecastHero pushToast={pushToast} />}
            {activeTab === 'bengal-map' && (
              <BengalMapExplorer
                selectedArea={selectedArea}
                onSelectArea={setSelectedArea}
                pushToast={pushToast}
                onViewUpcoming={() => setActiveTab('upcoming')}
              />
            )}
            {activeTab === 'upcoming' && (
              <UpcomingWeatherReports
                selectedArea={selectedArea}
                onSelectArea={setSelectedArea}
                onOpenMap={() => setActiveTab('bengal-map')}
                pushToast={pushToast}
              />
            )}
            {activeTab === 'simulator' && <WhatIfSimulator />}
            {activeTab === 'analytics' && <HistoricalAnalytics />}
            {activeTab === 'model' && <ModelPerformance />}
          </TabErrorBoundary>
        </main>

        {/* Architectural Footer */}
        <HairlineNewsletterFooter />
      </div>
    </div>
  );
}
