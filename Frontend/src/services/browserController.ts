export type BrowserAction =
  | { action: 'open_website'; url: string; label?: string }
  | { action: 'search_google'; query: string; label?: string }
  | { action: 'search_youtube'; query: string; label?: string }
  | { action: 'search_wikipedia'; query: string; label?: string }
  | { action: 'youtube_play'; query: string; label?: string }
  | { action: 'browser_media'; command: 'pause' | 'next' | 'previous' | 'stop'; label?: string }
  | { action: 'system'; target: 'interview' | 'notes' | 'coding' | 'settings'; label?: string };

function openTab(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer');
}

function youtubeSearchUrl(query: string) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

function googleSearchUrl(query: string) {
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

function wikipediaSearchUrl(query: string) {
  return `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(query)}`;
}

export function executeBrowserAction(action: BrowserAction) {
  switch (action.action) {
    case 'open_website':
      openTab(action.url);
      return action.label || `Opened ${action.url}`;
    case 'search_google':
      openTab(googleSearchUrl(action.query));
      return action.label || `Searching Google for ${action.query}`;
    case 'search_youtube':
      openTab(youtubeSearchUrl(action.query));
      return action.label || `Searching YouTube for ${action.query}`;
    case 'search_wikipedia':
      openTab(wikipediaSearchUrl(action.query));
      return action.label || `Searching Wikipedia for ${action.query}`;
    case 'youtube_play':
      openTab(youtubeSearchUrl(action.query));
      return action.label || `Playing ${action.query} on YouTube`;
    case 'browser_media':
      return action.label || `${action.command} media`;
    case 'system':
      if (action.target === 'interview') {
        window.dispatchEvent(new CustomEvent('jarvis:open-interview'));
        return action.label || 'Opened interview mode';
      }
      if (action.target === 'notes') {
        window.dispatchEvent(new CustomEvent('jarvis:open-notes'));
        return action.label || 'Opened notes';
      }
      if (action.target === 'coding') {
        window.dispatchEvent(new CustomEvent('jarvis:open-coding'));
        return action.label || 'Opened coding practice';
      }
      window.dispatchEvent(new CustomEvent('jarvis:open-settings'));
      return action.label || 'Opened settings';
    default:
      return 'No action executed';
  }
}
