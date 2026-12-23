import React, { useState } from "react";

export function AdminPanel({ onSave, currentUrl, currentKey }: { onSave: (url: string, key: string) => void, currentUrl: string, currentKey: string }) {
  const [url, setUrl] = useState(currentUrl);
  const [key, setKey] = useState(currentKey);

  return (
    <div className="p-6 bg-gray-900 text-white rounded-lg max-w-xl mx-auto mt-10 shadow-xl border border-gray-800">
      <h2 className="text-2xl font-bold mb-4">অ্যাডমিন প্যানেল — রাউটার সেটিংস</h2>
      <div className="mb-4">
        <label className="block text-sm font-medium mb-1">Gateway API URL</label>
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className="w-full p-2 bg-gray-800 border border-gray-700 rounded text-white"
          placeholder="https://ai.bunonfabrics.com/v1"
        />
      </div>
      <div className="mb-4">
        <label className="block text-sm font-medium mb-1">API Key (Bearer)</label>
        <input
          type="password"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          className="w-full p-2 bg-gray-800 border border-gray-700 rounded text-white"
          placeholder="sk-cp-..."
        />
      </div>
      <button
        onClick={() => onSave(url, key)}
        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded font-semibold text-white"
      >
        সেভ করুন
      </button>
    </div>
  );
}
