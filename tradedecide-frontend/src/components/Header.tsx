import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-indigo-600 rounded flex items-center justify-center">
            <span className="text-white font-bold text-xl">T</span>
          </div>
          <h1 className="text-xl font-bold text-slate-100 tracking-tight">
            Trade<span className="text-indigo-400">Decide</span>
          </h1>
        </div>
        <div className="hidden md:flex items-center space-x-6">
          <nav className="flex items-center space-x-4">
            <a href="#" className="text-sm font-medium text-slate-400 hover:text-white transition-colors">Dashboard</a>
            <a href="#" className="text-sm font-medium text-slate-400 hover:text-white transition-colors">Analysis</a>
            <a href="#" className="text-sm font-medium text-slate-400 hover:text-white transition-colors">History</a>
          </nav>
          <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors">
            Get Started
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
