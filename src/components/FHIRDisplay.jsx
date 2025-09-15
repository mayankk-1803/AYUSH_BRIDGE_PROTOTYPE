import React from 'react';

function FHIRDisplay({ bundle }) {
  if (!bundle) return null;

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Generated FHIR Bundle
        </h3>
        <div className="flex items-center space-x-2 text-sm text-gray-600">
          <span>Bundle ID: {bundle.id}</span>
          <span>•</span>
          <span>{new Date(bundle.timestamp).toLocaleString()}</span>
        </div>
      </div>

      <div className="bg-gray-50 rounded-lg p-4 max-h-96 overflow-y-auto">
        <pre className="text-sm text-gray-800 whitespace-pre-wrap">
          {JSON.stringify(bundle, null, 2)}
        </pre>
      </div>

      <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
        <div className="flex items-center space-x-2">
          <div className="w-5 h-5 bg-green-600 rounded-full flex items-center justify-center">
            <span className="text-white text-xs">✓</span>
          </div>
          <div>
            <p className="text-sm font-medium text-green-800">
              FHIR R4 Compliant Bundle Generated
            </p>
            <p className="text-xs text-green-600">
              Ready for EMR integration and insurance processing
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 flex space-x-3">
        <button className="flex-1 bg-teal-600 text-white py-2 px-4 rounded-lg hover:bg-teal-700 transition-colors text-sm font-medium">
          Send to EMR
        </button>
        <button className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium">
          Export Bundle
        </button>
      </div>
    </div>
  );
}

export default FHIRDisplay;