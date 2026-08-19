import React, { useEffect, useState } from 'react';

const NseChart = () => {
  const [symbol, setSymbol] = useState('BANKNIFTY');
  const [widget, setWidget] = useState(null);

  // Popular Indian indices and stocks with correct TradingView symbols
  const stockOptions = [
    { label: 'Bank Nifty', value: 'BANKNIFTY' },
    { label: 'Nifty 50', value: 'NIFTY' },
    { label: 'Sensex', value: 'SENSEX' },
    { label: 'TCS', value: 'ATCS' }, 
    { label: 'Apple', value: 'AAPL' }, 
    { label: 'Microsoft', value: 'MSFT' } 
  ];

  useEffect(() => {
    const createWidget = () => {
      if (widget) {
        widget.remove();
      }

      const container = document.getElementById('tradingview_12345');
      if (container) {
        container.innerHTML = '';
      }

      // For indices, we'll use "INDEX:". For stocks, we'll default to "NASDAQ:"
      const formattedSymbol = symbol.includes('NIFTY') || symbol === 'SENSEX' 
        ? `INDEX:${symbol}` 
        : `NASDAQ:${symbol}`;

      const newWidget = new window.TradingView.widget({
        autosize: true,
        width: '100%',
        height: 900,
        symbol: formattedSymbol,
        interval: 'D',
        timezone: 'Etc/UTC',
        theme: 'dark',
        style: '1',
        locale: 'en',
        toolbar_bg: '#f1f3f6',
        enable_publishing: false,
        container_id: 'tradingview_12345',
        hide_side_toolbar: false,
        allow_symbol_change: true,
        watchlist: [
          'INDEX:NIFTY',
          'INDEX:BANKNIFTY',
          'INDEX:SENSEX',
          'NASDAQ:AAPL',
          'NASDAQ:MSFT',
          'NASDAQ:TSLA'
        ],
        details: true,
        calendar: true
      });

      setWidget(newWidget);
    };

    if (!window.TradingView) {
      const script = document.createElement('script');
      script.src = 'https://s3.tradingview.com/tv.js';
      script.async = true;
      script.onload = createWidget;
      document.body.appendChild(script);

      return () => {
        document.body.removeChild(script);
      };
    } else {
      createWidget();
    }
  }, [symbol]);

  const handleSymbolChange = (event) => {
    setSymbol(event.target.value);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <label htmlFor="stockSelect" className="font-medium">
          Select Symbol:
        </label>
        <select
          id="stockSelect"
          value={symbol}
          onChange={handleSymbolChange}
          className="p-2 border rounded-md border-gray-300 focus:border-blue-500 focus:outline-none"
        >
          {stockOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      
      <div id="tradingview_12345" className="w-full h-[600px] border rounded-lg" />
      
      <div className="text-sm text-gray-600">
        Currently viewing: {symbol.includes('NIFTY') || symbol === 'SENSEX' 
          ? `INDEX:${symbol}` 
          : `NASDAQ:${symbol}`}
      </div>
    </div>
  );
};

export default NseChart;