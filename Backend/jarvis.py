import os
import sys
import time
import webbrowser
import random
import subprocess
import importlib
import importlib.util
from pathlib import Path
from typing import Optional

try:
    import speech_recognition as sr
except Exception:
    sr = None

try:
    import pyttsx3
except Exception:
    pyttsx3 = None

try:
    wikipedia = importlib.import_module("wikipedia") if importlib.util.find_spec("wikipedia") else None
except Exception:
    wikipedia = None


APP_SHORTCUTS = {
    "notepad": "notepad",
    "calculator": "calc",
    "code": "code",  # VS Code CLI if available
    "chrome": "chrome",
    "edge": "msedge",
    "vlc": "vlc",
    "spotify": "spotify",
    "word": "winword",
    "excel": "excel",
    "powerpoint": "powerpnt",
    "terminal": "cmd",
    "powershell": "powershell",
    "command prompt": "cmd",
    "notion": "notion",
    "slack": "slack",
    "discord": "discord",
    "calculator": "calc",
}

JOKES = [
    "Why do programmers prefer dark mode? Because light attracts bugs.",
    "Why did the developer go broke? Because he used up all his cache.",
]

NOTES_FILE = Path(__file__).parent / "jarvis_notes.txt"

_engine = None


def normalize_text(s: str) -> str:
    return " ".join(s.lower().strip().split())


def strip_trailing_politeness(value: str) -> str:
    parts = normalize_text(value).split()
    while parts and parts[-1] in {"please", "now", "today"}:
        parts.pop()
    return " ".join(parts)


def init_tts():
    global _engine
    if pyttsx3 is None:
        return None
    if _engine is None:
        _engine = pyttsx3.init()
        # set a friendly voice rate
        try:
            _engine.setProperty('rate', 150)
        except Exception:
            pass
    return _engine


def speak(text: str):
    engine = init_tts()
    if engine:
        engine.say(text)
        engine.runAndWait()
    else:
        print("Jarvis (TTS unavailable):", text)


def listen_once(timeout=5, phrase_time_limit=8):
    if sr is None:
        return None
    r = sr.Recognizer()
    with sr.Microphone() as source:
        r.adjust_for_ambient_noise(source, duration=0.5)
        try:
            audio = r.listen(source, timeout=timeout, phrase_time_limit=phrase_time_limit)
        except sr.WaitTimeoutError:
            return None
    try:
        return r.recognize_google(audio)  # type: ignore[attr-defined]
    except Exception:
        return None


def open_website(command: str) -> bool:
    if "youtube" in command:
        webbrowser.open("https://www.youtube.com")
        return True
    if "google" in command:
        webbrowser.open("https://www.google.com")
        return True
    if "gmail" in command:
        webbrowser.open("https://mail.google.com")
        return True
    if "stack overflow" in command or "stackoverflow" in command:
        webbrowser.open("https://stackoverflow.com")
        return True
    return False


def launch_app(command: str) -> bool:
    for key, exe in APP_SHORTCUTS.items():
        if key in command:
            try:
                # try to find executable in PATH
                path = shutil_which(exe)
                if path:
                    subprocess.Popen([path])
                else:
                    # fallback to startfile on Windows or Popen name
                    if os.name == 'nt':
                        os.startfile(exe)
                    else:
                        subprocess.Popen([exe])
                return True
            except Exception:
                return False
    return False


def shutil_which(name: str):
    try:
        from shutil import which
        return which(name)
    except Exception:
        return None


def tell_joke() -> bool:
    joke = random.choice(JOKES)
    speak(joke)
    return True


def play_music() -> bool:
    music_folder = Path.home() / "Music"
    if music_folder.exists():
        # open the folder so user can pick
        try:
            if os.name == 'nt':
                os.startfile(str(music_folder))
            else:
                subprocess.Popen(["xdg-open", str(music_folder)])
            return True
        except Exception:
            return False
    return False


def take_note(text: Optional[str] = None) -> bool:
    if text is None:
        speak("What would you like me to write down?")
        text = input("Note: ")
    try:
        with open(NOTES_FILE, "a", encoding="utf-8") as f:
            f.write(f"{time.ctime()}: {text}\n")
        speak("Note saved.")
        return True
    except Exception:
        speak("Sorry, I couldn't save the note.")
        return False


def search_wikipedia(query: str) -> bool:
    if wikipedia is None:
        speak("Wikipedia module not available.")
        return False
    try:
        summary = wikipedia.summary(query, sentences=2)
        speak(summary)
        return True
    except Exception:
        speak("I couldn't find that on Wikipedia.")
        return False


def process_command(command: str):
    if not command:
        return
    cmd = strip_trailing_politeness(command)
    print("Processing:", cmd)

    if open_website(cmd):
        speak("Opening website.")
        return

    if launch_app(cmd):
        speak("Launching application.")
        return

    if "joke" in cmd or "tell me a joke" in cmd:
        tell_joke()
        return

    if "play music" in cmd or "play some music" in cmd:
        if play_music():
            speak("Opening your music folder.")
        else:
            speak("I couldn't find your music folder.")
        return

    if "note" in cmd or "take a note" in cmd or "remember" in cmd:
        # extract after keywords if present
        # naive: take the whole command as note
        take_note(cmd)
        return

    if cmd.startswith("search ") or cmd.startswith("wiki ") or cmd.startswith("who is "):
        # strip leading verb
        q = cmd
        for p in ("search ", "wiki ", "who is "):
            if q.startswith(p):
                q = q[len(p):]
                break
        search_wikipedia(q)
        return

    speak("Sorry, I didn't understand that command.")


def main_loop():
    speak("Jarvis online.")
    print("Jarvis ready. Say 'Jarvis' to wake me.")
    while True:
        print("Listening for wake word...")
        text = listen_once(timeout=6, phrase_time_limit=6)
        if text:
            txt = normalize_text(text)
            print("Heard:", txt)
            if "jarvis" in txt:
                # remove wake word and polite tails
                cmd = txt.replace("jarvis", "").strip()
                cmd = strip_trailing_politeness(cmd)
                if not cmd:
                    speak("Yes?")
                    # give user a chance to speak a command
                    cmd = listen_once(timeout=6, phrase_time_limit=8) or ""
                process_command(cmd)
        time.sleep(0.3)


if __name__ == "__main__":
    # allow quick test with a command argument
    if len(sys.argv) > 1:
        process_command(" ".join(sys.argv[1:]))
        sys.exit(0)
    try:
        main_loop()
    except KeyboardInterrupt:
        print("Goodbye")
        sys.exit(0)
