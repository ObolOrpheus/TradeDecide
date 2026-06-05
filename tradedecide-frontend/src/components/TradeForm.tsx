import React, { useState } from 'react';

interface TradeFormProps {
  onAnalyze: (data: any) => void;
  isLoading: boolean;
}

const TradeForm: React.FC<TradeFormProps> = ({ onAnalyze, isLoading }) => {
  const [formData, setFormData] = useState({
    instrument: '',
    timeframe: '',
    entryIdea: '',
    chartContext: '',
    riskTolerance: 'medium',
    accountSize: '',
    riskPercent: '1',
    tradingStyle: 'day',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAnalyze(formData);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl">
      <h2 className="text-xl font-semibold text-slate-100 mb-6">Trade Analysis Request</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-400">Instrument / Pair</label>
            <input
              type="text"
              name="instrument"
              value={formData.instrument}
              onChange={handleChange}
              placeholder="e.g. EURUSD, BTCUSDT"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-400">Timeframe</label>
            <input
              type="text"
              name="timeframe"
              value={formData.timeframe}
              onChange={handleChange}
              placeholder="e.g. 1H, 4H, Daily"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-400">Entry Idea / Setup</label>
          <textarea
            name="entryIdea"
            value={formData.entryIdea}
            onChange={handleChange}
            placeholder="Describe your entry reason, levels, and pattern..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-slate-200 h-24 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            required
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-400">Current Chart Context</label>
          <textarea
            name="chartContext"
            value={formData.chartContext}
            onChange={handleChange}
            placeholder="Trend, support/resistance, indicators, recent news..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-slate-200 h-24 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-400">Risk Tolerance</label>
            <select
              name="riskTolerance"
              value={formData.riskTolerance}
              onChange={handleChange}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-400">Trading Style</label>
            <select
              name="tradingStyle"
              value={formData.tradingStyle}
              onChange={handleChange}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            >
              <option value="scalp">Scalp</option>
              <option value="day">Day Trade</option>
              <option value="swing">Swing Trade</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-400">Risk per Trade (%)</label>
            <input
              type="number"
              name="riskPercent"
              value={formData.riskPercent}
              onChange={handleChange}
              step="0.1"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-400">Account Size (Optional)</label>
          <input
            type="number"
            name="accountSize"
            value={formData.accountSize}
            onChange={handleChange}
            placeholder="Total balance"
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className={`w-full py-3 px-4 rounded-lg font-semibold text-white transition-all shadow-lg ${
            isLoading 
              ? 'bg-slate-700 cursor-not-allowed' 
              : 'bg-indigo-600 hover:bg-indigo-700 active:transform active:scale-[0.98]'
          }`}
        >
          {isLoading ? (
            <span className="flex items-center justify-center">
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Processing Analysis...
            </span>
          ) : 'Analyze Trade Idea'}
        </button>
      </form>
    </div>
  );
};

export default TradeForm;
