
import React, { useState, useEffect } from 'react';
import axios from 'axios';

const AdsList = () => {
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Replace with your actual values
  const accessToken = 'EAAHzEM0wShMBOydwslLb5ENKZAI0CyQVzI1iffrEaY84WnkVPt2QKxvieUxH7F0IOZAyC3FLTzHbmiutiJ35TsGOjzAQRhjzBkDTzpAA6mOkThjZAtUZA26dt0uKR8msdUHXcSzuGL981XUUY0fVTZAqSmQoYzpAHZASOcnLWODMio5gYDp61FDPDqXANjHOBp9vQRM6KZB'; // Your token
  const adAccountId = 'act_4085541075066548'; 

  useEffect(() => {
    const fetchAds = async () => {
      try {
        const response = await axios.get(
          `https://graph.facebook.com/v19.0/${adAccountId}/ads`,
          {
            params: {
              access_token: accessToken,
              fields: 'id,name,status,creative{thumbnail_url,name},adset{name}',
              limit: 50,
            },
          }
        );
        setAds(response.data.data);
        setLoading(false);
      } catch (err) {
        setError(
          err.response?.data?.error?.message || 'Failed to fetch ads.'
        );
        setLoading(false);
      }
    };

    fetchAds();
  }, [accessToken, adAccountId]);

  return (
    <div className="min-h-screen bg-gray-100 p-2">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-6">My Facebook Ads</h1>

        {loading && (
          <div className="text-center text-gray-600">Loading ads...</div>
        )}

        {error && (
          <div className="bg-red-100 text-red-700 p-4 rounded-md mb-4">
            {error}
          </div>
        )}

        {!loading && !error && (
          <div className="grid gap-6">
            {ads.length > 0 ? (
              ads.map((ad) => (
                <div
                  key={ad.id}
                  className="bg-white p-4 rounded-lg shadow-md flex items-start space-x-4"
                >
                  {ad.creative?.thumbnail_url && (
                    <img
                      src={ad.creative.thumbnail_url}
                      alt={ad.name}
                      className="w-20 h-20 object-cover rounded-md"
                    />
                  )}
                  <div className="flex-1">
                    <h2 className="text-xl font-semibold text-gray-900">
                      {ad.name || 'Unnamed Ad'}
                    </h2>
                    <p className="text-gray-600">
                      <span className="font-medium">Status:</span>{' '}
                      <span
                        className={`${
                          ad.status === 'ACTIVE'
                            ? 'text-green-600'
                            : 'text-red-600'
                        }`}
                      >
                        {ad.status}
                      </span>
                    </p>
                    <p className="text-gray-600">
                      <span className="font-medium">Ad Set:</span>{' '}
                      {ad.adset?.name || 'N/A'}
                    </p>
                    {ad.creative?.name && (
                      <p className="text-gray-600">
                        <span className="font-medium">Creative:</span>{' '}
                        {ad.creative.name}
                      </p>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-600 text-center">No ads found.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdsList;