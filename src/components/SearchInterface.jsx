import React, { useState, useEffect } from 'react';
import axios from 'axios';

function SearchInterface({ selectedCodes, setSelectedCodes, onSaveToEMR }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    const searchTimeout = setTimeout(async () => {
      if (searchQuery.length >= 2) {
        setIsSearching(true);
        try {
          const response = await axios.get(`/api/search?q=${searchQuery}`);
          setSearchResults(response.data.results);
          setShowDropdown(true);
        } catch (error) {
          console.error('Search failed:', error);
        }
        setIsSearching(false);
      } else {
        setShowDropdown(false);
      }
    }, 300);

    return () => clearTimeout(searchTimeout);
  }, [searchQuery]);

  const handleSelectCode = (namasteCode, icd11Code, display) => {
    const newCode = {
      namasteCode: namasteCode?.code || searchResults?.ai?.namasteCode,
      namasteDisplay: namasteCode?.display || display,
      icd11Code: icd11Code?.code || searchResults?.ai?.icd11Code,
      icd11Display: icd11Code?.display || display,
      display: display,
      isAISuggested: searchResults?.ai?.suggested || false
    };

    const exists = selectedCodes.some(
      code => code.namasteCode === newCode.namasteCode && code.icd11Code === newCode.icd11Code
    );

    if (!exists) {
      setSelectedCodes([...selectedCodes, newCode]);
    }
    
    setSearchQuery('');
    setShowDropdown(false);
  };

  const removeCode = (index) => {
    setSelectedCodes(selectedCodes.filter((_, i) => i !== index));
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Disease Code Search
        </h3>
        
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Type disease name (e.g., 'Jwara', 'Fever', 'Headache')"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          
          {isSearching && (
            <div className="absolute right-3 top-3">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            </div>
          )}

          {/* Auto-complete Dropdown */}
          {showDropdown && searchResults && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-96 overflow-y-auto">
              {/* AI Suggestions */}
              {searchResults.ai.suggested && (
                <div className="border-b border-gray-200">
                  <div className="px-4 py-2 bg-blue-50">
                    <div className="flex items-center space-x-2">
                      <div className="w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center">
                        <span className="text-white text-xs">AI</span>
                      </div>
                      <span className="text-sm font-medium text-blue-800">
                        AI Suggestion ({(searchResults.ai.confidence * 100).toFixed(0)}% confidence)
                      </span>
                    </div>
                  </div>
                  <div
                    onClick={() => handleSelectCode(null, null, searchQuery)}
                    className="px-4 py-3 hover:bg-gray-50 cursor-pointer"
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-medium text-gray-900">{searchQuery}</p>
                        <p className="text-sm text-gray-500">
                          NAMASTE: {searchResults.ai.namasteCode} | ICD-11: {searchResults.ai.icd11Code}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* NAMASTE Results */}
              {searchResults.namaste.length > 0 && (
                <>
                  <div className="px-4 py-2 bg-gray-50">
                    <span className="text-sm font-medium text-gray-700">NAMASTE Codes</span>
                  </div>
                  {searchResults.namaste.map((code, index) => (
                    <div
                      key={`namaste-${index}`}
                      onClick={() => {
                        const matchingIcd11 = searchResults.icd11.find(icd => 
                          icd.display.toLowerCase().includes(searchQuery.toLowerCase())
                        );
                        handleSelectCode(code, matchingIcd11, code.display);
                      }}
                      className="px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100"
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-medium text-gray-900">{code.display}</p>
                          <p className="text-sm text-gray-500">Code: {code.code}</p>
                        </div>
                        <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                          NAMASTE
                        </span>
                      </div>
                    </div>
                  ))}
                </>
              )}

              {/* ICD-11 Results */}
              {searchResults.icd11.length > 0 && (
                <>
                  <div className="px-4 py-2 bg-gray-50">
                    <span className="text-sm font-medium text-gray-700">ICD-11 Codes</span>
                  </div>
                  {searchResults.icd11.map((code, index) => (
                    <div
                      key={`icd11-${index}`}
                      onClick={() => {
                        const matchingNameste = searchResults.namaste.find(nam => 
                          nam.display.toLowerCase().includes(searchQuery.toLowerCase())
                        );
                        handleSelectCode(matchingNameste, code, code.display);
                      }}
                      className="px-4 py-3 hover:bg-gray-50 cursor-pointer"
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-medium text-gray-900">{code.display}</p>
                          <p className="text-sm text-gray-500">Code: {code.code}</p>
                        </div>
                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                          ICD-11
                        </span>
                      </div>
                    </div>
                  ))}
                </>
              )}

              {searchResults.namaste.length === 0 && searchResults.icd11.length === 0 && !searchResults.ai.suggested && (
                <div className="px-4 py-3 text-gray-500 text-center">
                  No matching codes found
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Selected Codes */}
      {selectedCodes.length > 0 && (
        <div className="mb-6">
          <h4 className="text-md font-medium text-gray-900 mb-3">Selected Codes</h4>
          <div className="space-y-2">
            {selectedCodes.map((code, index) => (
              <div key={index} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <p className="font-medium text-gray-900">{code.display}</p>
                    {code.isAISuggested && (
                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                        AI Suggested
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    <span className="inline-block mr-4">NAMASTE: {code.namasteCode}</span>
                    <span className="inline-block">ICD-11: {code.icd11Code}</span>
                  </div>
                </div>
                <button
                  onClick={() => removeCode(index)}
                  className="text-red-600 hover:text-red-800 p-1"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Save to EMR Button */}
      <button
        onClick={onSaveToEMR}
        disabled={selectedCodes.length === 0}
        className={`w-full py-3 px-6 rounded-lg font-medium transition-colors ${
          selectedCodes.length > 0
            ? 'bg-blue-600 text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2'
            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
        }`}
      >
        Save to EMR ({selectedCodes.length} codes selected)
      </button>
    </div>
  );
}

export default SearchInterface;