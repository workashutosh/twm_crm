import React, { useState } from 'react';
import apiInstance from "@api/apiInstance";
import { Check, Mail, IndianRupee, TrendingUp, Send } from 'lucide-react';

const Sendmail = () => {
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [clientEmail, setClientEmail] = useState('');
  const [customPackage, setCustomPackage] = useState({
    duration: '',
    price: '',
    tipsPerDay: '',
    investment: '',
    profit: ''
  });
  const [isCustom, setIsCustom] = useState(false);
  const [loading, setLoading] = useState(false);

  const packages = [
    {
      id: 1,
      price: '₹10,000',
      duration: '15 Days',
      tipsPerDay: '1 Tip Per Day',
      investment: '₹30,000',
      profit: '₹2,000 to ₹4,000 per trade',
      features: ['Trading calls via WhatsApp, SMS, and Emails']
    },
    {
      id: 2,
      price: '₹18,000',
      duration: 'Month',
      tipsPerDay: '2 Tip Per Day',
      investment: '₹30,000',
      profit: '₹2,000 to ₹4,000 per trade',
      features: ['Trading calls via WhatsApp, SMS, and Emails' , 'Tips with Proper Stop Loss & Target']
    },
    {
      id: 3,
      price: '₹35,000',
      duration: 'Month',
      tipsPerDay: '3 Tip Per Day',
      investment: '₹1,00,000',
      profit: '₹8,000 to ₹10,000 per trade',
      features: ['Tips with Proper Stop Loss & Target', 'Trading calls via WhatsApp, SMS, and Emails']
    },
    {
      id: 4,
      name: 'Equity Basic',
      price: '₹12,000',
      duration: 'Month',
      tipsPerDay: '1 Intraday Tip Daily',
      features: [
        'Approx. 16 - 18 Calls in a Month',
        'Tips with Proper Stop Loss & Target',
        'Live Market Customer Support Available',
        'Trading calls via WhatsApp, SMS, and Emails'
      ]
    },
    {
      id: 5,
      name: 'Equity Pro',
      price: '₹35,000',
      duration: 'Month',
      tipsPerDay: '1 to 2 Intraday Tips Daily',
      features: [
        'Complementary BTST and Short Term',
        'Expiry Special Alerts Every Weekly Expiry',
        'Live Market Customer Support Available',
        'Trading calls via WhatsApp, SMS, and Emails'
      ]
    }
  ];
  

  const handleSubmit = async (e) => {
    e.preventDefault();
    const packageToSend = isCustom ? customPackage : selectedPackage;
    setLoading(true);
    
    try {
      const response = await apiInstance(
        '/sendmail.php',
        'POST',
        {
          email: clientEmail,
          packageDetails: packageToSend,
          from: 'service@twmresearchalert.com'
        }
      );
      
      if (response.data.success) {
        alert('Email sent successfully!');
        setClientEmail('');
        setSelectedPackage(null);
        if (isCustom) {
          setCustomPackage({
            duration: '',
            price: '',
            tipsPerDay: '',
            investment: '',
            profit: ''
          });
        }
      } else {
        alert('Failed to send email. Please try again.');
      }
    } catch (error) {
      alert('Error sending email: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

return (
    <div className="mx-auto p-8 bg-gray-50 ">
      <h1 className="text-4xl font-extrabold mb-8 text-center text-gray-800 tracking-wide">
        Package Selection Portal
      </h1>
  
      <div className="mb-8 text-center">
        <div className="flex items-center justify-center gap-4 w-full">
          <div className="relative w-full max-w-xl">
            <Mail className="absolute left-3 top-3 text-gray-400" size={20} />
            <input
              type="email"
              placeholder="Enter Client Email Address"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border rounded-full shadow-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition"
            />
          </div>
          <button
            onClick={handleSubmit}
            disabled={loading || !clientEmail || (!selectedPackage && !isCustom)}
            className={`px-6 py-3 font-medium rounded-full flex items-center justify-center gap-2 text-white transition-all ${
              loading || !clientEmail || (!selectedPackage && !isCustom)
                ? 'bg-gray-300 cursor-not-allowed'
                : 'bg-green-500 hover:bg-green-600'
            }`}
          >
            {loading ? 'Sending...' : <><Send size={20} /> Send</>}
          </button>
        </div>
      </div>
  
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
        {packages.map((pkg) => (
          <div 
            key={pkg.id}
            className={`cursor-pointer p-6 rounded-2xl border hover:shadow-xl transition-transform transform hover:-translate-y-1 ${
              selectedPackage?.id === pkg.id ? 'border-blue-500 border-2 bg-blue-50' : 'border-gray-200 bg-white'
            }`}
            onClick={() => {
              setSelectedPackage(pkg);
              setIsCustom(false);
            }}
          >
            <div className="text-2xl font-semibold mb-3 text-blue-600 flex items-center">
              <IndianRupee className="mr-2" size={20} />
              {pkg.price} / {pkg.duration}
            </div>
            <ul className="space-y-3">
              <li className="flex items-center text-gray-700">
                <Check className="text-green-500 mr-3" size={20} />
                {pkg.tipsPerDay}
              </li>
              <li className="flex items-center text-gray-700">
                <TrendingUp className="text-green-500 mr-3" size={20} />
                Required Investment: {pkg.investment}
              </li>
              <li className="flex items-center text-gray-700">
                <TrendingUp className="text-green-500 mr-3" size={20} />
                Profit approx.: {pkg.profit}
              </li>
              {pkg.features.map((feature, index) => (
                <li key={index} className="flex items-center text-gray-700">
                  <Check className="text-green-500 mr-3" size={20} />
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
  
      <button
        className="mb-8 px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white font-medium rounded-full shadow-md hover:shadow-lg hover:from-blue-600 hover:to-blue-700 transition-all mx-auto block"
        onClick={() => {
          setIsCustom(!isCustom);
          setSelectedPackage(null);
        }}
      >
        {isCustom ? 'Hide Custom Package' : 'Create Custom Package'}
      </button>
  
      {isCustom && (
        <div className="mb-8 p-8 border rounded-2xl bg-white shadow-md">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <input
              placeholder="Duration (e.g., '1 Month')"
              value={customPackage.duration}
              onChange={(e) => setCustomPackage({...customPackage, duration: e.target.value})}
              className="px-5 py-3 border rounded-full shadow-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition"
            />
            <input
              placeholder="Price (e.g., '₹20,000')"
              value={customPackage.price}
              onChange={(e) => setCustomPackage({...customPackage, price: e.target.value})}
              className="px-5 py-3 border rounded-full shadow-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition"
            />
            <input
              placeholder="Tips Per Day"
              value={customPackage.tipsPerDay}
              onChange={(e) => setCustomPackage({...customPackage, tipsPerDay: e.target.value})}
              className="px-5 py-3 border rounded-full shadow-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition"
            />
            <input
              placeholder="Required Investment"
              value={customPackage.investment}
              onChange={(e) => setCustomPackage({...customPackage, investment: e.target.value})}
              className="px-5 py-3 border rounded-full shadow-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition"
            />
            <input
              placeholder="Profit Range"
              value={customPackage.profit}
              onChange={(e) => setCustomPackage({...customPackage, profit: e.target.value})}
              className="px-5 py-3 border rounded-full shadow-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition"
            />
          </div>
        </div>
      )}
    </div>
  );
  
  
};

export default Sendmail;