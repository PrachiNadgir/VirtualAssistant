import React, { useState, useContext } from 'react';
import { userDataContext } from '../Context/userContext';
import { useNavigate } from 'react-router-dom';

export default function JarvisControl() {
  const { serverURL } = useContext(userDataContext);
  const navigate = useNavigate();
  const [cmd, setCmd] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState('');
  const [error, setError] = useState('');

  const sendCommand = async () => {
    if (!cmd.trim()) return;
    setLoading(true);
    setResponse('');
    setError('');
    try {
      const base = serverURL || '';
      const res = await fetch(base + '/api/jarvis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: cmd }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Request failed');
      setResponse(json.output || 'No output');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 bg-zinc-900 p-3 rounded shadow-lg w-[min(92vw,20rem)] z-50">
      <div className="flex gap-2">
        <input
          aria-label="Jarvis command"
          value={cmd}
          onChange={(e) => setCmd(e.target.value)}
          placeholder="Give Jarvis a command"
          className="flex-1 min-w-0 px-3 py-2 rounded bg-black text-white border border-zinc-700"
        />
        <button
          onClick={sendCommand}
          disabled={loading}
          className="px-3 py-2 bg-white text-black rounded"
        >
          {loading ? '...' : 'Send'}
        </button>
        <button
          onClick={() => navigate('/customize')}
          className="px-3 py-2 bg-zinc-700 text-white rounded"
        >
          Photo
        </button>
      </div>
      {response && <div className="mt-2 text-sm text-green-400">{response}</div>}
      {error && <div className="mt-2 text-sm text-red-400">{error}</div>}
    </div>
  );
}
