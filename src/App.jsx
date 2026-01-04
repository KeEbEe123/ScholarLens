import React, { useState, useRef, useEffect } from 'react';
import { 
  ArrowLeft, 
  ArrowRight, 
  RotateCw, 
  Home, 
  Plus, 
  X,
  Lock,
  Search
} from 'lucide-react';
import './App.css';

function App() {
  const [tabs, setTabs] = useState([
    { id: 1, url: 'https://www.google.com', title: 'New Tab', isLoading: false }
  ]);
  const [activeTabId, setActiveTabId] = useState(1);
  const [urlInput, setUrlInput] = useState('https://www.google.com');
  const [webviewSize, setWebviewSize] = useState({ width: 800, height: 600 });
  const webviewRef = useRef(null);
  const containerRef = useRef(null);
  const nextTabId = useRef(2);

  const activeTab = tabs.find(tab => tab.id === activeTabId);

  useEffect(() => {
    if (activeTab) {
      setUrlInput(activeTab.url);
    }
  }, [activeTabId, activeTab]);

  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        setWebviewSize({
          width: containerRef.current.offsetWidth,
          height: containerRef.current.offsetHeight
        });
      }
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    
    // Update size after a short delay to ensure layout is complete
    setTimeout(updateSize, 100);

    return () => window.removeEventListener('resize', updateSize);
  }, []);

  useEffect(() => {
    const webview = webviewRef.current;
    if (!webview) return;

    const handleDidStartLoading = () => {
      updateTab(activeTabId, { isLoading: true });
    };

    const handleDidStopLoading = () => {
      updateTab(activeTabId, { isLoading: false });
    };

    const handlePageTitleUpdated = (e) => {
      updateTab(activeTabId, { title: e.title });
    };

    const handleDidNavigate = (e) => {
      updateTab(activeTabId, { url: e.url });
      setUrlInput(e.url);
    };

    webview.addEventListener('did-start-loading', handleDidStartLoading);
    webview.addEventListener('did-stop-loading', handleDidStopLoading);
    webview.addEventListener('page-title-updated', handlePageTitleUpdated);
    webview.addEventListener('did-navigate', handleDidNavigate);
    webview.addEventListener('did-navigate-in-page', handleDidNavigate);

    return () => {
      webview.removeEventListener('did-start-loading', handleDidStartLoading);
      webview.removeEventListener('did-stop-loading', handleDidStopLoading);
      webview.removeEventListener('page-title-updated', handlePageTitleUpdated);
      webview.removeEventListener('did-navigate', handleDidNavigate);
      webview.removeEventListener('did-navigate-in-page', handleDidNavigate);
    };
  }, [activeTabId]);

  const updateTab = (tabId, updates) => {
    setTabs(prevTabs =>
      prevTabs.map(tab =>
        tab.id === tabId ? { ...tab, ...updates } : tab
      )
    );
  };

  const handleNavigate = (url) => {
    let finalUrl = url;
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      if (url.includes('.') && !url.includes(' ')) {
        finalUrl = 'https://' + url;
      } else {
        finalUrl = 'https://www.google.com/search?q=' + encodeURIComponent(url);
      }
    }
    
    updateTab(activeTabId, { url: finalUrl });
    setUrlInput(finalUrl);
    
    if (webviewRef.current) {
      webviewRef.current.src = finalUrl;
    }
  };

  const handleUrlSubmit = (e) => {
    e.preventDefault();
    handleNavigate(urlInput);
  };

  const handleBack = () => {
    if (webviewRef.current && webviewRef.current.canGoBack()) {
      webviewRef.current.goBack();
    }
  };

  const handleForward = () => {
    if (webviewRef.current && webviewRef.current.canGoForward()) {
      webviewRef.current.goForward();
    }
  };

  const handleReload = () => {
    if (webviewRef.current) {
      webviewRef.current.reload();
    }
  };

  const handleHome = () => {
    handleNavigate('https://www.google.com');
  };

  const addNewTab = () => {
    const newTab = {
      id: nextTabId.current++,
      url: 'https://www.google.com',
      title: 'New Tab',
      isLoading: false
    };
    setTabs([...tabs, newTab]);
    setActiveTabId(newTab.id);
  };

  const closeTab = (tabId, e) => {
    e.stopPropagation();
    if (tabs.length === 1) return;
    
    const tabIndex = tabs.findIndex(tab => tab.id === tabId);
    const newTabs = tabs.filter(tab => tab.id !== tabId);
    setTabs(newTabs);
    
    if (activeTabId === tabId) {
      const newActiveTab = newTabs[Math.max(0, tabIndex - 1)];
      setActiveTabId(newActiveTab.id);
    }
  };

  return (
    <div className="browser">
      <div className="tab-bar">
        <div className="tabs">
          {tabs.map(tab => (
            <div
              key={tab.id}
              className={`tab ${tab.id === activeTabId ? 'active' : ''}`}
              onClick={() => setActiveTabId(tab.id)}
            >
              <span className="tab-title">{tab.title}</span>
              {tabs.length > 1 && (
                <button
                  className="tab-close"
                  onClick={(e) => closeTab(tab.id, e)}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          ))}
          <button className="new-tab-btn" onClick={addNewTab}>
            <Plus size={16} />
          </button>
        </div>
      </div>

      <div className="toolbar">
        <div className="nav-buttons">
          <button onClick={handleBack} className="nav-btn" title="Back">
            <ArrowLeft size={18} />
          </button>
          <button onClick={handleForward} className="nav-btn" title="Forward">
            <ArrowRight size={18} />
          </button>
          <button 
            onClick={handleReload} 
            className={`nav-btn ${activeTab?.isLoading ? 'loading' : ''}`}
            title="Reload"
          >
            <RotateCw size={18} />
          </button>
          <button onClick={handleHome} className="nav-btn" title="Home">
            <Home size={18} />
          </button>
        </div>

        <form onSubmit={handleUrlSubmit} className="url-bar">
          <div className="url-input-wrapper">
            <Lock size={14} className="lock-icon" />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              className="url-input"
              placeholder="Search or enter URL"
            />
            <Search size={16} className="search-icon" />
          </div>
        </form>
      </div>

      <div className="webview-container" ref={containerRef}>
        {tabs.map(tab => (
          <webview
            key={tab.id}
            ref={tab.id === activeTabId ? webviewRef : null}
            src={tab.url}
            style={{ 
              width: `${webviewSize.width}px`, 
              height: `${webviewSize.height}px`,
              display: tab.id === activeTabId ? 'block' : 'none'
            }}
            allowpopups="true"
          />
        ))}
      </div>
    </div>
  );
}

export default App;
