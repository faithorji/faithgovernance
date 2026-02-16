"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";

interface SearchBarProps {
  placeholder?: string;
  onSearch?: (query: string) => void;
  recentSearches?: boolean;
  maxRecentSearches?: number;
  className?: string;
  autoFocus?: boolean;
  searchType?: "id" | "text" | "both";
  suggestions?: string[];
  onSuggestionSelect?: (suggestion: string) => void;
  isLoading?: boolean;
  clearable?: boolean;
}

export function SearchBar({
  placeholder = "Search Proposal ID...",
  onSearch,
  recentSearches = false,
  maxRecentSearches = 5,
  className = "",
  autoFocus = false,
  searchType = "id",
  suggestions = [],
  onSuggestionSelect,
  isLoading = false,
  clearable = true,
}: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [recentSearchList, setRecentSearchList] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const debouncedQuery = useDebounce(query, 300);

  // Load recent searches from localStorage on mount
  useEffect(() => {
    if (recentSearches) {
      const stored = localStorage.getItem("recentProposalSearches");
      if (stored) {
        try {
          setRecentSearchList(JSON.parse(stored));
        } catch (e) {
          console.error("Failed to parse recent searches", e);
        }
      }
    }
  }, [recentSearches]);

  // Save recent searches to localStorage
  const saveRecentSearch = (searchQuery: string) => {
    if (!recentSearches || !searchQuery.trim()) return;
    
    const updated = [
      searchQuery,
      ...recentSearchList.filter(s => s !== searchQuery)
    ].slice(0, maxRecentSearches);
    
    setRecentSearchList(updated);
    localStorage.setItem("recentProposalSearches", JSON.stringify(updated));
  };

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current && 
        !dropdownRef.current.contains(event.target as Node) &&
        inputRef.current && 
        !inputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setShowSuggestions(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      // Focus first suggestion item
      const firstSuggestion = document.querySelector('[data-suggestion-item="0"]') as HTMLElement;
      firstSuggestion?.focus();
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    
    const trimmedQuery = query.trim();
    
    // Validate based on search type
    if (searchType === "id") {
      // Ensure it's a valid number for ID search
      if (!/^\d+$/.test(trimmedQuery)) {
        alert("Please enter a valid numeric Proposal ID");
        return;
      }
    }
    
    // Save to recent searches
    saveRecentSearch(trimmedQuery);
    
    // Call custom onSearch if provided
    if (onSearch) {
      onSearch(trimmedQuery);
    } else {
      // Default behavior - search by ID
      router.push(`/proposals/${trimmedQuery}`);
    }
    
    setShowSuggestions(false);
  };

  const handleSuggestionClick = (suggestion: string) => {
    setQuery(suggestion);
    setShowSuggestions(false);
    
    if (onSuggestionSelect) {
      onSuggestionSelect(suggestion);
    } else {
      handleSearch(new Event('submit') as any);
    }
  };

  const handleRecentSearchClick = (recent: string) => {
    setQuery(recent);
    setShowSuggestions(false);
    handleSearch(new Event('submit') as any);
  };

  const clearSearch = () => {
    setQuery("");
    inputRef.current?.focus();
  };

  const clearRecentSearches = () => {
    setRecentSearchList([]);
    localStorage.removeItem("recentProposalSearches");
  };

  // Filter suggestions based on query
  const filteredSuggestions = suggestions.filter(s => 
    s.toLowerCase().includes(query.toLowerCase())
  );

  const showRecent = recentSearches && recentSearchList.length > 0 && !query && isFocused;
  const showFilteredSuggestions = suggestions.length > 0 && query && filteredSuggestions.length > 0;

  return (
    <div className={`relative w-full ${className}`}>
      <form onSubmit={handleSearch} className="relative">
        <input
          ref={inputRef}
          type={searchType === "id" ? "number" : "text"}
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            setIsFocused(true);
            setShowSuggestions(true);
          }}
          onBlur={() => {
            // Delay to allow click on suggestions
            setTimeout(() => setIsFocused(false), 200);
          }}
          onKeyDown={handleKeyDown}
          autoFocus={autoFocus}
          className="w-full rounded-lg sm:rounded-xl border border-white/10 bg-white/5 px-3 sm:px-4 py-2.5 sm:py-3 pl-9 sm:pl-10 pr-16 sm:pr-20 text-sm text-white placeholder-white/30 focus:border-white/20 focus:outline-none focus:ring-0 transition min-h-[44px]"
          aria-label="Search"
        />
        
        <span className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 text-white/30 text-sm sm:text-base pointer-events-none">
          🔍
        </span>
        
        <div className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 sm:gap-2">
          {clearable && query && (
            <button
              type="button"
              onClick={clearSearch}
              className="text-white/30 hover:text-white/50 transition p-1 text-sm"
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
          
          <button
            type="submit"
            disabled={isLoading}
            className="bg-white/10 hover:bg-white/20 text-white px-2 sm:px-3 py-1 rounded-md text-xs sm:text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Submit search"
          >
            {isLoading ? (
              <span className="flex items-center gap-1">
                <span className="animate-spin">⚪</span>
                <span className="hidden sm:inline">Searching...</span>
              </span>
            ) : (
              <span className="hidden sm:inline">Search</span>
            )}
          </button>
        </div>
      </form>

      {/* Suggestions Dropdown */}
      {(showSuggestions || isFocused) && (showRecent || showFilteredSuggestions) && (
        <div
          ref={dropdownRef}
          className="absolute z-50 mt-1 w-full bg-gray-800 border border-white/10 rounded-lg shadow-xl max-h-60 overflow-y-auto"
          role="listbox"
        >
          {/* Recent Searches */}
          {showRecent && (
            <div className="p-2">
              <div className="flex items-center justify-between px-2 py-1">
                <span className="text-xs text-white/50">Recent Searches</span>
                <button
                  onClick={clearRecentSearches}
                  className="text-xs text-white/30 hover:text-white/50 transition"
                >
                  Clear
                </button>
              </div>
              {recentSearchList.map((recent, index) => (
                <button
                  key={recent}
                  onClick={() => handleRecentSearchClick(recent)}
                  className="w-full text-left px-3 py-2 hover:bg-white/10 rounded-md transition flex items-center gap-2 text-sm text-white"
                  data-suggestion-item={index}
                >
                  <span className="text-white/30">🕒</span>
                  <span className="flex-1 truncate">{recent}</span>
                </button>
              ))}
            </div>
          )}

          {/* Suggestions */}
          {showFilteredSuggestions && (
            <div className="p-2 border-t border-white/10">
              <div className="px-2 py-1">
                <span className="text-xs text-white/50">Suggestions</span>
              </div>
              {filteredSuggestions.map((suggestion, index) => (
                <button
                  key={suggestion}
                  onClick={() => handleSuggestionClick(suggestion)}
                  className="w-full text-left px-3 py-2 hover:bg-white/10 rounded-md transition flex items-center gap-2 text-sm text-white"
                  data-suggestion-item={index}
                >
                  <span className="text-white/30">💡</span>
                  <span className="flex-1 truncate">{suggestion}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Quick Filters */}
      <div className="mt-2 flex flex-wrap gap-1 sm:gap-2">
        <button
          onClick={() => handleRecentSearchClick("active")}
          className="px-2 py-1 text-xs bg-white/5 hover:bg-white/10 text-white/70 rounded-md transition"
        >
          🔥 Active
        </button>
        <button
          onClick={() => handleRecentSearchClick("completed")}
          className="px-2 py-1 text-xs bg-white/5 hover:bg-white/10 text-white/70 rounded-md transition"
        >
          ✅ Completed
        </button>
        <button
          onClick={() => handleRecentSearchClick("trending")}
          className="px-2 py-1 text-xs bg-white/5 hover:bg-white/10 text-white/70 rounded-md transition"
        >
          📈 Trending
        </button>
      </div>

      {/* Search Stats (optional) */}
      {query && (
        <div className="mt-1 text-xs text-white/30 px-2">
          Searching for proposal ID: {query}
        </div>
      )}
    </div>
  );
}

// Custom hook for debouncing
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}
