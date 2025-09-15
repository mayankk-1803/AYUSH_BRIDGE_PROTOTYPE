import React, { useState, useEffect } from 'react';
import LoginForm from './components/LoginForm';
import SearchInterface from './components/SearchInterface';
import FHIRDisplay from './components/FHIRDisplay';
import axios from 'axios';

function App() {
  const [user, setUser] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [selectedCodes, setSelectedCodes] = useState([]);
  const [fhirBundle, setFhirBundle] = useState(null);
  const [insuranceClaim, setInsuranceClaim] = useState(null);

  const handleLogin = async (credentials) => {
    try {
      const response = await axios.post('/api/auth/login', credentials);
      if (response.data.success) {
        setUser(response.data.user);
        setSessionId(response.data.sessionId);
      }
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  const handleSaveToEMR = async () => {
    try {
      const response = await axios.post('/api/bundle-upload', {
        problemList: selectedCodes,
        sessionId
      });
      
      setFhirBundle(response.data.bundle);
      setInsuranceClaim(response.data.insuranceClaim);
    } catch (error) {
      console.error('Failed to save to EMR:', error);
    }
  };

  const handleLogout = () => {
    setUser(null);
    setSessionId(null);
    setSelectedCodes([]);
    setFhirBundle(null);
    setInsuranceClaim(null);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-teal-50">
        <LoginForm onLogin={handleLogin} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-teal-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">AB</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">AyushBridge</h1>
                <p className="text-sm text-gray-500">FHIR R4 Terminology Service</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">Dr. {user.username}</p>
                <p className="text-xs text-gray-500">ABHA Verified</p>
              </div>
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Search Interface */}
          <div className="space-y-6">
            <SearchInterface
              selectedCodes={selectedCodes}
              setSelectedCodes={setSelectedCodes}
              onSaveToEMR={handleSaveToEMR}
            />
            
            {insuranceClaim && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center space-x-2">
                  <div className="w-5 h-5 bg-green-600 rounded-full flex items-center justify-center">
                    <span className="text-white text-xs">✓</span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-green-800">
                      {insuranceClaim.message}
                    </p>
                    <p className="text-xs text-green-600">
                      Claim ID: {insuranceClaim.claimId}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* FHIR Display */}
          <div>
            {fhirBundle && <FHIRDisplay bundle={fhirBundle} />}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;