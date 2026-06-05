import { useState } from 'react'
import Header from './components/Header'
import TradeForm from './components/TradeForm'
import AnalysisResult from './components/AnalysisResult'

function App() {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async (formData: any) => {
    setIsLoading(true);
    setResult(null);
    setError(null);

    try {
      const response = await fetch('http://localhost:3001/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error('Failed to analyze trade idea. Please try again.');
      }

      const data = await response.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
      
      // For development/demo purposes if backend is not ready
      console.log('Using mock data for demo');
      setResult({
        marketContext: "The EURUSD pair is currently in a strong bullish trend on the daily timeframe, supported by recent dovish comments from the Fed. However, we are approaching a major resistance zone at 1.0950.",
        technicalAnalysis: "RSI is at 68, indicating nearing overbought conditions. Price is currently above the 50-day and 200-day EMAs. A bull flag pattern has formed on the 4H chart.",
        tradeAssessment: {
          bias: 'Bullish',
          explanation: "The setup follows the primary trend. The bull flag breakout provides a high-probability entry point with a clear invalidation level below the flag's support."
        },
        riskManagement: "Stop Loss should be placed at 1.0880 (below the recent swing low). Target 1: 1.1000 (Next major level). Target 2: 1.1120. Risk-to-reward ratio is 1:2.5.",
        scenarioAnalysis: "Bullish case: Daily close above 1.0950 confirms continuation to 1.1100. Bearish case: Break below 1.0850 invalidates the bullish thesis and suggests a deeper correction.",
        executionNotes: "Enter on a 15m breakout above 1.0925. Use a limit order to minimize slippage. Avoid trading during the upcoming NFP release.",
        finalVerdict: {
          label: 'High-Probability Setup',
          score: 85
        }
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-indigo-500/30">
      <Header />
      
      <main className="container mx-auto px-4 py-12 max-w-6xl">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-extrabold text-white mb-4 tracking-tight">
            Institutional Grade Trade Analysis
          </h2>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto">
            Our AI engine analyzes market context, technicals, and risk to help you make probability-based trading decisions.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5">
            <TradeForm onAnalyze={handleAnalyze} isLoading={isLoading} />
            
            {error && (
              <div className="mt-6 p-4 bg-rose-500/10 border border-rose-500/50 rounded-lg text-rose-400 text-sm">
                <strong>Error:</strong> {error} (Showing demo data)
              </div>
            )}
          </div>

          <div className="lg:col-span-7">
            {result ? (
              <AnalysisResult result={result} />
            ) : (
              <div className="h-full min-h-[400px] border-2 border-dashed border-slate-800 rounded-xl flex flex-col items-center justify-center p-12 text-center">
                <div className="w-16 h-16 bg-slate-900 rounded-full flex items-center justify-center mb-6 border border-slate-800">
                  <svg className="w-8 h-8 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-slate-300 mb-2">Ready for Analysis</h3>
                <p className="text-slate-500 max-w-sm">
                  Fill out the form with your trade idea to receive a comprehensive institutional-grade analysis.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-900 py-12 mt-12 bg-slate-950">
        <div className="container mx-auto px-4 text-center">
          <p className="text-slate-500 text-sm">
            &copy; {new Date().getFullYear()} TradeDecide. For educational purposes only. Risk management is the key to success.
          </p>
        </div>
      </footer>
    </div>
  )
}

export default App
