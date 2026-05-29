import axios from 'axios';
import { parseVoiceCommand, splitVoiceCommand } from './voiceCommandParser';
import { executeBrowserAction, type BrowserAction } from './browserController';
import {
  buildYouTubeSearchUrl,
  buildYouTubeWatchUrl,
  resolveYouTubePlaybackRequest,
  searchYouTubeVideo,
} from './youtubeService';

export type ActionFeedItem = {
  id: string;
  text: string;
  detail?: string;
  status: 'pending' | 'running' | 'done' | 'error';
  timestamp: string;
};

export type ActionEngineOptions = {
  serverURL: string;
  timezone: string;
  onFeedItem: (item: ActionFeedItem) => void;
  onAssistantReply: (message: string) => void;
  onSpeak: (message: string) => Promise<boolean>;
  onError: (message: string) => void;
  onTyping: (value: boolean) => void;
};

type AssistantIntentResponse = {
  type?: string;
  targetUrl?: string;
  userinput?: string;
  response?: string;
  playUrl?: string;
  title?: string;
  videoId?: string;
  thumbnail?: string;
};

function nowStamp() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function feedItem(text: string, status: ActionFeedItem['status'], detail?: string): ActionFeedItem {
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    text,
    detail,
    status,
    timestamp: nowStamp(),
  };
}

function openPlaybackPlaceholder() {
  if (typeof window === 'undefined') {
    return null;
  }

  return window.open('about:blank', '_blank');
}

function openPlaybackTab(url: string, playbackTab: Window | null) {
  if (playbackTab) {
    playbackTab.location.href = url;
    return;
  }

  if (typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

async function announce(options: ActionEngineOptions, message: string) {
  options.onAssistantReply(message);
  await options.onSpeak(message);
}

async function playYouTubeFromQuery(
  options: ActionEngineOptions,
  clause: string,
  explicitQuery?: string,
  explicitTitle?: string,
  playbackTab: Window | null = null,
) {
  const request = resolveYouTubePlaybackRequest(clause);
  const query = (explicitQuery || request?.query || clause || '').trim();

  options.onFeedItem(feedItem('Searching YouTube.', 'running', query));
  options.onTyping(true);

  try {
    const video = await searchYouTubeVideo(options.serverURL, query);
    const playbackUrl = video ? buildYouTubeWatchUrl(video.videoId) : buildYouTubeSearchUrl(query);
    openPlaybackTab(playbackUrl, playbackTab);

    const title = explicitTitle || video?.title || query;
    options.onFeedItem(feedItem(video ? 'Found a song.' : 'Opened YouTube search.', 'done', title));
    options.onFeedItem(feedItem('Playing now.', 'done', title));
    await announce(options, video ? 'Found a song.' : 'Opened YouTube search.');
    await announce(options, 'Playing now.');
    return true;
  } catch (error: any) {
    const fallbackUrl = buildYouTubeSearchUrl(query);
    openPlaybackTab(fallbackUrl, playbackTab);

    const message = error?.response?.data?.message || error?.response?.data?.error || error?.message || 'YouTube playback failed';
    options.onFeedItem(feedItem('YouTube search opened.', 'error', query));
    options.onError(message);
    await announce(options, 'I could not complete the YouTube search.');
    return true;
  } finally {
    options.onTyping(false);
  }
}

function normalizeIntentToAction(intent: AssistantIntentResponse, clause: string): BrowserAction | null {
  const type = intent.type || '';
  const query = (intent.userinput || clause || '').trim();
  const url = intent.targetUrl || '';
  const lowerClause = clause.toLowerCase();

  if (/\bopen\s+gmail\b/.test(lowerClause) || /\bmail\b/.test(lowerClause)) {
    return { action: 'open_website', url: 'https://mail.google.com/', label: intent.response || 'Opening Gmail.' };
  }

  if (/\bopen\s+spotify\b/.test(lowerClause)) {
    return { action: 'open_website', url: 'https://open.spotify.com/', label: intent.response || 'Opening Spotify.' };
  }

  if (/\bopen\s+linkedin\b/.test(lowerClause)) {
    return { action: 'open_website', url: 'https://www.linkedin.com/', label: intent.response || 'Opening LinkedIn.' };
  }

  if (/\bopen\s+chatgpt\b/.test(lowerClause) || /\bchatgpt\b/.test(lowerClause)) {
    return { action: 'open_website', url: 'https://chatgpt.com/', label: intent.response || 'Opening ChatGPT.' };
  }

  if (/\bopen\s+google\b/.test(lowerClause)) {
    return { action: 'open_website', url: 'https://www.google.com/', label: intent.response || 'Opening Google.' };
  }

  if (/\bopen\s+youtube\b/.test(lowerClause)) {
    return { action: 'open_website', url: 'https://www.youtube.com/', label: intent.response || 'Opening YouTube.' };
  }

  if (/\bsearch\s+wikipedia\b/.test(lowerClause)) {
    return { action: 'search_wikipedia', query: query.replace(/^search\s+wikipedia\s+/i, ''), label: intent.response || `Searching Wikipedia for ${query}.` };
  }

  if (/\bsearch\s+youtube\b/.test(lowerClause)) {
    return { action: 'search_youtube', query: query.replace(/^search\s+youtube\s+/i, ''), label: intent.response || `Searching YouTube for ${query}.` };
  }

  if (/\bsearch\s+google\b/.test(lowerClause) || /^search\s+/i.test(lowerClause)) {
    return { action: 'search_google', query: query.replace(/^search\s+(google\s+)?/i, ''), label: intent.response || `Searching Google for ${query}.` };
  }

  if (type === 'open-url' && url) {
    return { action: 'open_website', url, label: intent.response || `Opened ${url}` };
  }

  if (type === 'google-search') {
    return { action: 'search_google', query: query || clause, label: intent.response || `Searching Google for ${query || clause}.` };
  }

  if (type === 'wikipedia-search') {
    return { action: 'search_wikipedia', query: query || clause, label: intent.response || `Searching Wikipedia for ${query || clause}.` };
  }

  if (type === 'calculator-open') {
    return { action: 'open_website', url: 'https://www.online-calculator.com/', label: intent.response || 'Opening calculator.' };
  }

  if (type === 'instagram-open') {
    return { action: 'open_website', url: 'https://www.instagram.com/', label: intent.response || 'Opening Instagram.' };
  }

  if (type === 'facebook-open') {
    return { action: 'open_website', url: 'https://www.facebook.com/', label: intent.response || 'Opening Facebook.' };
  }

  if (type === 'weather-show') {
    return { action: 'open_website', url: 'https://www.weather.com/', label: intent.response || 'Opening weather.' };
  }

  if (type === 'open-linkedin') {
    return { action: 'open_website', url: 'https://www.linkedin.com/', label: intent.response || 'Opening LinkedIn.' };
  }

  if (type === 'open-gmail') {
    return { action: 'open_website', url: 'https://mail.google.com/', label: intent.response || 'Opening Gmail.' };
  }

  if (type === 'system') {
    const lower = clause.toLowerCase();
    if (lower.includes('interview')) return { action: 'system', target: 'interview', label: intent.response || 'Opened interview mode.' };
    if (lower.includes('note')) return { action: 'system', target: 'notes', label: intent.response || 'Opened notes.' };
    if (lower.includes('coding')) return { action: 'system', target: 'coding', label: intent.response || 'Opened coding practice.' };
    return { action: 'system', target: 'settings', label: intent.response || 'Opened settings.' };
  }

  if (type === 'general') {
    return null;
  }

  if (query && /^(open|launch|start)\b/i.test(clause)) {
    return { action: 'open_website', url, label: intent.response || `Opened ${query}` };
  }

  return null;
}

export function createActionEngine(options: ActionEngineOptions) {
  async function resolveIntent(clause: string): Promise<AssistantIntentResponse> {
    const response = await axios.post(
      `${options.serverURL}/api/user/asktoassistant`,
      { command: clause, timezone: options.timezone },
      { withCredentials: true }
    );
    return response.data || {};
  }

  async function runCommand(command: string) {
    const parsed = parseVoiceCommand(command);
    const clauses = parsed.clauses.length ? parsed.clauses : splitVoiceCommand(parsed.raw);

    if (!clauses.length) {
      return;
    }

    for (const clause of clauses) {
      options.onFeedItem(feedItem(clause, 'running', 'Resolving intent'));
      options.onTyping(true);

      try {
        const playbackRequest = resolveYouTubePlaybackRequest(clause);
        if (playbackRequest) {
          const placeholder = openPlaybackPlaceholder();
          await playYouTubeFromQuery(options, clause, playbackRequest.query, playbackRequest.label, placeholder);
          continue;
        }

        const intent = await resolveIntent(clause);

        if (intent.type === 'youtube-open') {
          openPlaybackTab('https://www.youtube.com/', openPlaybackPlaceholder());
          options.onFeedItem(feedItem('Opened YouTube.', 'done', clause));
          options.onAssistantReply(intent.response || 'Opening YouTube.');
          await options.onSpeak(intent.response || 'Opening YouTube.');
          continue;
        }

        if (intent.type === 'youtube-play') {
          const placeholder = openPlaybackPlaceholder();
          await playYouTubeFromQuery(
            options,
            clause,
            intent.userinput || clause,
            intent.title || intent.userinput || clause,
            placeholder
          );
          continue;
        }

        const action = normalizeIntentToAction(intent, clause);
        const confirmation = intent.response || 'Action ready.';

        if (action) {
          const executedLabel = executeBrowserAction(action);
          options.onFeedItem(feedItem(executedLabel, 'done', clause));
          options.onAssistantReply(confirmation);
          await options.onSpeak(confirmation);
          continue;
        }

        options.onFeedItem(feedItem(confirmation, 'done', clause));
        options.onAssistantReply(confirmation);
        await options.onSpeak(confirmation);
      } catch (error: any) {
        const message = error?.response?.data?.message || error?.response?.data?.error || error?.message || 'Action engine failed';
        options.onFeedItem(feedItem(message, 'error', clause));
        options.onError(message);
        await options.onSpeak('I could not complete that action.');
      } finally {
        options.onTyping(false);
      }
    }
  }

  return {
    runCommand,
  };
}