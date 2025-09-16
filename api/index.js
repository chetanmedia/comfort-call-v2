import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { handleAgentCall } from './agent-call.js';
import { handleScheduledCall, getScheduledCallStatus, cancelScheduledCall } from './scheduled-call.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

// Verify environment variables
const requiredEnvVars = [
  'TWILIO_ACCOUNT_SID',
  'TWILIO_AUTH_TOKEN',
  'TWILIO_PHONE_NUMBER',
  'ELEVEN_LABS_API_KEY',
  'ELEVEN_LABS_AGENT_ID',
  'ELEVEN_LABS_AGENT_PHONE_NUMBER_ID'
];

const missingEnvVars = requiredEnvVars.filter(varName => !process.env[varName]);
if (missingEnvVars.length > 0) {
  console.error('Missing required environment variables:', missingEnvVars);
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok',
    environment: {
      hasEnvVars: requiredEnvVars.map(v => `${v}: ${!!process.env[v]}`),
      twilioNumber: process.env.TWILIO_PHONE_NUMBER,
      agentId: process.env.ELEVEN_LABS_AGENT_ID
    }
  });
});

// AI Agent call endpoint
app.post('/api/agent-call', handleAgentCall);

// Scheduled call endpoint
app.post('/api/schedule-call', handleScheduledCall);

// Get scheduled call status
app.get('/api/schedule-status/:scheduleId', (req, res) => {
  const status = getScheduledCallStatus(req.params.scheduleId);
  if (status) {
    res.json({ success: true, status });
  } else {
    res.status(404).json({ success: false, error: 'Scheduled call not found' });
  }
});

// Cancel scheduled call
app.post('/api/cancel-schedule/:scheduleId', (req, res) => {
  const cancelled = cancelScheduledCall(req.params.scheduleId);
  if (cancelled) {
    res.json({ success: true, message: 'Call cancelled successfully' });
  } else {
    res.status(404).json({ success: false, error: 'Scheduled call not found or already executed' });
  }
});

// Call status webhook
app.post('/api/call-status', (req, res) => {
  console.log('Call Status Update:', {
    callSid: req.body.CallSid,
    status: req.body.CallStatus,
    duration: req.body.CallDuration,
    timestamp: new Date().toLocaleString()
  });
  res.status(200).end();
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'An unexpected error occurred',
    details: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
  console.log('Environment:', {
    nodeEnv: process.env.NODE_ENV,
    hasEnvVars: requiredEnvVars.map(v => `${v}: ${!!process.env[v]}`),
    twilioNumber: process.env.TWILIO_PHONE_NUMBER,
    agentId: process.env.ELEVEN_LABS_AGENT_ID
  });
});