import React from 'react';

const ClientPortfolio = ({ userId }) => {
  const iframeSrc = `https://www.testsite.tradenstocko.com/Home/Autosqarapartialview?userid=${userId}`;

  return (
    <div className="p-4 max-w-screen-xl mx-auto">
      <h2 className="text-2xl font-semibold mb-4">Client Portfolio</h2>

      <div className="border rounded-lg shadow overflow-hidden h-[80vh]">
        <iframe
          src={iframeSrc}
          title="Client Portfolio"
          className="w-full h-full"
          frameBorder="0"
        />
      </div>
    </div>
  );
};

export default ClientPortfolio;
