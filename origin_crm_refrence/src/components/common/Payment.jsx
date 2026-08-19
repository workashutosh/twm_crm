import React, { useState } from 'react'
import axios from 'axios'

function Main() {
  const [amount, setAmount] = useState('')


  const handlePayment = async () => {

    const numAmount = parseFloat(amount)
    if (isNaN(numAmount)) {
      alert('Please enter a valid amount')
      return
    }
    
    try {
      // const result = await axios.post('http://192.168.1.40:5000/api/paymentURL', {
      const result = await axios.post('https://tradedge-server.onrender.com/api/paymentURL', {
        amount,
        redirectUrl: `https://www.apple.com/in`,
      });
      const response=result.data;
      // console.log("Payment URL response:", response);
      console.log("✔️  Payment URL generated");
      const paymentUrl = response.redirectUrl; // Adjust based on your API response structure
      // console.log("Payment URL:", paymentUrl);

      window.open(paymentUrl, '_blank').catch((err) => {
        console.error('Error opening URL:', err);
        alert('Failed to open the URL. Please try again later.');
      });
    } catch (error) {
      if (error instanceof Error) {
        console.error('Error opening URL:', error.message);
      } else {
        console.error('Error opening URL:', error);
      }
      console.error('Full Axios error:', error?.toJSON?.() || error);
      alert('Failed to open the URL. Please try again later.');
    } finally {
      // Remove setIsRedirecting since it's not defined
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '400px', margin: '0 auto' }}>
      <div style={{ marginBottom: '15px' }}>
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Enter amount"
          style={{
            width: '100%',
            padding: '8px',
            fontSize: '16px',
            borderRadius: '4px',
            border: '1px solid #ccc'
          }}
        />
      </div>
      <button
        onClick={handlePayment}
        style={{
          width: '100%',
          padding: '10px',
          fontSize: '16px',
          backgroundColor: '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer'
        }}
      >
        Process Payment
      </button>
    </div>
  )
}

export default Main
