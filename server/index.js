import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import multer from 'multer';
import csv from 'csv-parser';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB connection
mongoose.connect('mongodb://localhost:27017/ayushbridge', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
}).then(() => {
  console.log('Connected to MongoDB');
}).catch(() => {
  console.log('MongoDB not available, using in-memory storage');
});

// In-memory storage for prototype
let namasteCodeSystem = {
  resourceType: "CodeSystem",
  id: "namaste-codes",
  url: "http://ayushbridge.in/fhir/CodeSystem/namaste",
  version: "1.0.0",
  name: "NAMASTECodes",
  title: "NAMASTE Disease Codes",
  status: "active",
  concept: []
};

let icd11Data = [];
let userSessions = new Map();

// Configure multer for file uploads
const upload = multer({ dest: 'uploads/' });

// Load mock ICD-11 data
function loadICD11Data() {
  try {
    const data = fs.readFileSync(path.join(__dirname, 'data/icd11-mock.json'), 'utf8');
    icd11Data = JSON.parse(data);
    console.log('Loaded ICD-11 mock data');
  } catch (error) {
    console.log('Creating default ICD-11 mock data');
    icd11Data = [
      {
        code: "1D40",
        display: "Fever, unspecified",
        system: "http://id.who.int/icd/release/11/mms"
      },
      {
        code: "DA90",
        display: "Headache",
        system: "http://id.who.int/icd/release/11/mms"
      },
      {
        code: "MD90",
        display: "Cough",
        system: "http://id.who.int/icd/release/11/mms"
      }
    ];
  }
}

// Initialize data
loadICD11Data();

// AI rule-based matcher
function getAISuggestion(query) {
  const rules = {
    'jwara': { namaste: 'NAM_001', icd11: '1D40', confidence: 0.95 },
    'fever': { namaste: 'NAM_001', icd11: '1D40', confidence: 0.95 },
    'shirahsul': { namaste: 'NAM_002', icd11: 'DA90', confidence: 0.90 },
    'headache': { namaste: 'NAM_002', icd11: 'DA90', confidence: 0.90 },
    'kasa': { namaste: 'NAM_003', icd11: 'MD90', confidence: 0.88 },
    'cough': { namaste: 'NAM_003', icd11: 'MD90', confidence: 0.88 }
  };

  const suggestion = rules[query.toLowerCase()];
  return suggestion ? {
    suggested: true,
    confidence: suggestion.confidence,
    namasteCode: suggestion.namaste,
    icd11Code: suggestion.icd11
  } : { suggested: false };
}

// Mock ABHA OAuth login
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  
  if (username && password) {
    const sessionId = uuidv4();
    const userData = {
      id: sessionId,
      username,
      role: 'doctor',
      loginTime: new Date().toISOString()
    };
    
    userSessions.set(sessionId, userData);
    console.log(`User logged in: ${username} at ${userData.loginTime}`);
    
    res.json({
      success: true,
      sessionId,
      user: userData,
      message: 'ABHA OAuth simulation successful'
    });
  } else {
    res.status(401).json({ success: false, message: 'Invalid credentials' });
  }
});

// Ingest NAMASTE CSV
app.post('/api/ingest-namaste', upload.single('namasteFile'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const results = [];
  const filePath = req.file.path;

  fs.createReadStream(filePath)
    .pipe(csv())
    .on('data', (data) => results.push(data))
    .on('end', () => {
      // Convert CSV data to FHIR CodeSystem
      namasteCodeSystem.concept = results.map(row => ({
        code: row.code || `NAM_${results.indexOf(row) + 1}`,
        display: row.display || row.name,
        definition: row.definition || row.description || ''
      }));

      // Clean up uploaded file
      fs.unlinkSync(filePath);

      console.log(`Ingested ${results.length} NAMASTE codes`);
      
      res.json({
        message: 'NAMASTE codes ingested successfully',
        codeSystem: namasteCodeSystem,
        count: results.length
      });
    });
});

// Fetch ICD-11 data
app.get('/api/fetch-icd11', (req, res) => {
  res.json({
    resourceType: "Bundle",
    id: "icd11-mock-bundle",
    type: "collection",
    entry: icd11Data.map(code => ({
      resource: {
        resourceType: "CodeSystem",
        id: "icd11",
        concept: [code]
      }
    }))
  });
});

// Search endpoint
app.get('/api/search', (req, res) => {
  const query = req.query.q?.toLowerCase() || '';
  
  if (!query) {
    return res.json({ results: [] });
  }

  const namasteMatches = namasteCodeSystem.concept.filter(concept =>
    concept.display.toLowerCase().includes(query) ||
    concept.code.toLowerCase().includes(query)
  );

  const icd11Matches = icd11Data.filter(code =>
    code.display.toLowerCase().includes(query) ||
    code.code.toLowerCase().includes(query)
  );

  const aiSuggestion = getAISuggestion(query);

  const results = {
    query,
    namaste: namasteMatches,
    icd11: icd11Matches,
    ai: aiSuggestion,
    timestamp: new Date().toISOString()
  };

  console.log(`Search performed: "${query}" - Found ${namasteMatches.length} NAMASTE + ${icd11Matches.length} ICD-11 matches`);
  
  res.json({ results });
});

// Bundle upload endpoint
app.post('/api/bundle-upload', (req, res) => {
  const { problemList, sessionId } = req.body;
  
  const user = userSessions.get(sessionId);
  if (user) {
    console.log(`FHIR Bundle uploaded by ${user.username} at ${new Date().toISOString()}`);
  }

  // Generate FHIR ProblemList
  const fhirBundle = {
    resourceType: "Bundle",
    id: uuidv4(),
    type: "collection",
    timestamp: new Date().toISOString(),
    entry: [{
      resource: {
        resourceType: "List",
        id: uuidv4(),
        status: "current",
        mode: "working",
        title: "Problem List",
        code: {
          coding: [{
            system: "http://loinc.org",
            code: "11450-4",
            display: "Problem list - Reported"
          }]
        },
        subject: {
          reference: "Patient/example"
        },
        entry: problemList?.map(problem => ({
          item: {
            reference: `Condition/${uuidv4()}`,
            display: problem.display
          },
          coding: [
            {
              system: "http://ayushbridge.in/fhir/CodeSystem/namaste",
              code: problem.namasteCode,
              display: problem.display
            },
            {
              system: "http://id.who.int/icd/release/11/mms",
              code: problem.icd11Code,
              display: problem.icd11Display
            }
          ]
        })) || []
      }
    }]
  };

  res.json({
    message: 'FHIR Bundle processed successfully',
    bundle: fhirBundle,
    insuranceClaim: {
      ready: true,
      message: "Insurance claim ready for submission",
      claimId: uuidv4()
    }
  });
});

app.listen(PORT, () => {
  console.log(`AyushBridge server running on port ${PORT}`);
});

