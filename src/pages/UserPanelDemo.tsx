
import React from 'react';
import { UserPanel } from '@/components/UserPanel';

const UserPanelDemo = () => {
  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-gray-900 text-white py-4">
        <div className="max-w-6xl mx-auto px-6">
          <h1 className="text-2xl font-bold">Flat Design User Panel Demo</h1>
          <p className="text-gray-300">A modern, clean user interface with flat design principles</p>
        </div>
      </header>

      {/* Main Content */}
      <main className="py-8">
        <UserPanel />
      </main>

      {/* Footer */}
      <footer className="bg-gray-100 py-6 mt-12">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <p className="text-gray-600">Flat Design User Panel - Clean, Modern, and Minimal</p>
        </div>
      </footer>
    </div>
  );
};

export default UserPanelDemo;
