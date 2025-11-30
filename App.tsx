import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Header } from './components/Header';
import { NewsCard } from './components/NewsCard';
import { DetailView } from './components/DetailView';
import { Skeleton } from './components/Skeleton';
import { CategoryNav } from './components/CategoryNav';
import { fetchNews } from './services/geminiService';
import { NewsItem } from './types';
import { ChevronRight, ChevronLeft, RefreshCw, AlertCircle, Loader2, ArrowUpDown } from 'lucide-react';

function App() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isDark, setIsDark] = useState(false);
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('Home');
  
  // State to track if we are currently waiting for an image to load before switching
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Helper to preload an image. Returns true if successful, false otherwise.
  const preloadImage = (src: string): Promise<boolean> => {
    return new Promise((resolve) => {
      if (!src) {
        resolve(false); 
        return;
      }
      const img = new Image();
      img.referrerPolicy = "no-referrer"; // Match usage in NewsCard
      img.src = src;
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
    });
  };

  const loadNews = useCallback(async (category: string) => {
    setLoading(true);
    setError(null);
    setNews([]); // Clear current news to show skeleton
    try {
      const items = await fetchNews(category);
      if (items.length > 0) {
        setNews(items);
        setCurrentIndex(0);
        // Preload the first image immediately so it's ready when we turn off loading
        if (items[0].imageUrl) {
            await preloadImage(items[0].imageUrl);
        }
      } else {
        setError("Keine Nachrichten gefunden oder Verbindungsfehler.");
      }
    } catch (err) {
      setError("Ein unerwarteter Fehler ist aufgetreten.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadNews('Home');
  }, [loadNews]);

  // Handle category selection
  const handleCategorySelect = (category: string) => {
    if (category === selectedCategory && !error) return;
    setSelectedCategory(category);
    setSelectedNews(null); // Return to list view
    loadNews(category);
  };

  // Dark mode handler
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  // Lookahead Preloading: When the current index changes, preload the NEXT and PREV images in background
  useEffect(() => {
    if (news.length === 0) return;

    const nextIndex = (currentIndex + 1) % news.length;
    const prevIndex = (currentIndex - 1 + news.length) % news.length;

    const preloadList = [
      news[nextIndex]?.imageUrl,
      news[prevIndex]?.imageUrl
    ].filter(Boolean) as string[];

    preloadList.forEach(src => {
      const img = new Image();
      img.referrerPolicy = "no-referrer";
      img.src = src;
    });
  }, [currentIndex, news]);


  const handleNext = async () => {
    if (news.length === 0 || isTransitioning) return;
    
    setIsTransitioning(true);
    const nextIndex = (currentIndex + 1) % news.length;
    const nextItem = news[nextIndex];
    let imageToUse = nextItem.imageUrl;

    // Wait for the next image to be ready before switching state
    if (imageToUse) {
      const success = await preloadImage(imageToUse);
      
      // If primary failed, try the fallback and update the item state so UI renders the working one
      if (!success && nextItem.fallbackImageUrl) {
        imageToUse = nextItem.fallbackImageUrl;
        await preloadImage(imageToUse);
        
        const updatedNews = [...news];
        updatedNews[nextIndex] = { ...nextItem, imageUrl: imageToUse };
        setNews(updatedNews);
      }
    }
    
    setCurrentIndex(nextIndex);
    setIsTransitioning(false);
  };

  const handlePrev = async () => {
    if (news.length === 0 || isTransitioning) return;

    setIsTransitioning(true);
    const prevIndex = (currentIndex - 1 + news.length) % news.length;
    const prevItem = news[prevIndex];
    let imageToUse = prevItem.imageUrl;

    if (imageToUse) {
      const success = await preloadImage(imageToUse);
      
      if (!success && prevItem.fallbackImageUrl) {
        imageToUse = prevItem.fallbackImageUrl;
        await preloadImage(imageToUse);
        
        const updatedNews = [...news];
        updatedNews[prevIndex] = { ...prevItem, imageUrl: imageToUse };
        setNews(updatedNews);
      }
    }

    setCurrentIndex(prevIndex);
    setIsTransitioning(false);
  };

  const handleReadMore = () => {
    if (news[currentIndex]) {
      setSelectedNews(news[currentIndex]);
    }
  };

  const handleBack = () => {
    setSelectedNews(null);
  };

  const currentNews = news[currentIndex];

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-gray-900 transition-colors duration-300">
      
      {/* Top Decoration Border */}
      <div className="h-1 w-full bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600"></div>

      <Header isDark={isDark} toggleTheme={() => setIsDark(!isDark)} />

      <main className="flex-1 flex flex-col p-6 md:p-12 w-full max-w-[1600px] mx-auto relative pt-0">
        
        {/* Category Navigation */}
        <CategoryNav 
          selectedCategory={selectedCategory} 
          onSelectCategory={handleCategorySelect} 
        />

        {/* Trending Button / Indicator */}
        <div className="w-full max-w-7xl mx-auto mb-8 flex items-center px-2">
          <button className="flex items-center gap-2 border border-gray-300 dark:border-gray-700 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
            <ArrowUpDown className="w-3 h-3" />
            TRENDING
          </button>
        </div>
        
        {loading && !selectedNews && (
           <div className="w-full flex justify-center mt-4">
             <Skeleton />
           </div>
        )}

        {error && !loading && !selectedNews && (
          <div className="text-center p-8 bg-red-50 dark:bg-red-900/20 rounded-2xl mx-auto mt-4">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <p className="text-red-600 dark:text-red-400 font-medium mb-4">{error}</p>
            <button 
              onClick={() => loadNews(selectedCategory)}
              className="px-4 py-2 bg-red-100 dark:bg-red-800 text-red-700 dark:text-red-200 rounded-lg hover:bg-red-200 transition-colors flex items-center gap-2 mx-auto"
            >
              <RefreshCw className="w-4 h-4" /> Erneut versuchen
            </button>
          </div>
        )}

        {/* List View */}
        {!loading && !error && currentNews && !selectedNews && (
          <div className="w-full animate-fadeIn fade-in-duration-500 flex flex-col items-center justify-center min-h-[600px]">
            {/* 
                We pass a unique key to NewsCard to force a full re-render when switching news.
                This ensures animations play and internal image states reset cleanly.
            */}
            <NewsCard 
                key={currentNews.id} 
                item={currentNews} 
                onReadMore={handleReadMore} 
            />
            
            {/* Navigation Controls */}
            <div className="mt-16 w-full max-w-7xl mx-auto flex items-center justify-center gap-8 md:gap-12">
              
              {/* Prev Button */}
              <button 
                onClick={handlePrev}
                disabled={isTransitioning}
                className="group flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white hover:opacity-70 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed min-w-[100px] justify-end"
              >
                {isTransitioning ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                    <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                )}
                back news
              </button>

              {/* Pagination Dots */}
              <div className="flex gap-2">
                {news.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                        if (!isTransitioning) setCurrentIndex(idx);
                    }}
                    disabled={isTransitioning}
                    className={`w-2 h-2 rounded-full transition-all duration-300 ${
                      idx === currentIndex 
                        ? 'w-6 bg-gray-900 dark:bg-white' 
                        : 'bg-gray-300 dark:bg-gray-700 hover:bg-gray-400 dark:hover:bg-gray-600'
                    }`}
                    aria-label={`Go to news ${idx + 1}`}
                  />
                ))}
              </div>

              {/* Next Button */}
              <button 
                onClick={handleNext}
                disabled={isTransitioning}
                className="group flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white hover:opacity-70 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed min-w-[100px] justify-start"
              >
                next news
                {isTransitioning ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                )}
              </button>
            </div>
          </div>
        )}

        {/* Detail View */}
        {selectedNews && (
          <DetailView item={selectedNews} onBack={handleBack} />
        )}

      </main>
      
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.6s ease-out forwards;
        }
        /* Hide scrollbar for category nav but allow scroll */
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}

export default App;