import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import twilio from 'twilio';
import axios from 'axios';

const app = express();
const port = process.env.PORT || 3000;

// Initialize Twilio client
const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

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
app.use(express.static('public'));

// Health check endpoint for Vercel
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// AI Agent call endpoint
app.post('/api/agent-call', async (req, res) => {
  const { phoneNumber } = req.body;
  
  try {
    // Validate environment variables
    if (missingEnvVars.length > 0) {
      throw new Error(`Missing environment variables: ${missingEnvVars.join(', ')}`);
    }

    console.log('Making AI Agent call to:', phoneNumber);

    const requestBody = {
      agent_id: process.env.ELEVEN_LABS_AGENT_ID,
      agent_phone_number_id: process.env.ELEVEN_LABS_AGENT_PHONE_NUMBER_ID,
      to_number: phoneNumber,
      conversation_initiation_client_data: {
        initial_context: "You are an angry and concerned mother calling your child. Your child is at a friend's place, and you need them to come home immediately. Start with a stern greeting, express concern about them being out late, and insist they come home right away. Be persistent but still caring. Use phrases like 'Where have you been?' and 'I've been worried sick!' and 'You need to come home right now!' Act like a typical worried Indian mother.",
        conversation_settings: {
          mode: "casual",
          enable_sentiment_analysis: true,
          enable_topic_detection: true,
          silence_timeout_seconds: 15,
          max_duration_seconds: 300,
          no_speech_timeout_seconds: 60,
          recognition_timeout_seconds: 10
        },
        custom_data: {
          call_type: "mom_call",
          expected_duration: "medium",
          mom_mood: "worried_and_angry"
        }
      }
    };

    console.log('Sending request to ElevenLabs with agent_id:', process.env.ELEVEN_LABS_AGENT_ID);

    const response = await axios.post(
      'https://api.elevenlabs.io/v1/convai/twilio/outbound-call',
      requestBody,
      {
        headers: {
          'xi-api-key': process.env.ELEVEN_LABS_API_KEY,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('ElevenLabs response:', response.data);

    if (response.data.callSid) {
      const monitorCall = async () => {
        try {
          const call = await twilioClient.calls(response.data.callSid).fetch();
          console.log('Call Status Update:', {
            sid: call.sid,
            status: call.status,
            duration: call.duration,
            direction: call.direction,
            answeredBy: call.answeredBy,
            timestamp: new Date().toISOString()
          });

          if (['queued', 'ringing', 'in-progress'].includes(call.status)) {
            setTimeout(monitorCall, 5000);
          }
        } catch (error) {
          console.error('Call monitoring error:', error);
        }
      };

      monitorCall();
    }

    res.json({
      success: true,
      callSid: response.data.callSid,
      conversationId: response.data.conversation_id
    });
  } catch (error) {
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      response: error.response?.data,
      stack: error.stack
    });

    // Send a more detailed error message
    res.status(500).json({ 
      success: false, 
      error: error.response?.data?.message || error.message,
      details: {
        code: error.code,
        twilioError: error.response?.data?.error,
        elevenLabsError: error.response?.data?.detail
      }
    });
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

// Start server
app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
  console.log('Environment:', {
    nodeEnv: process.env.NODE_ENV,
    hasEnvVars: requiredEnvVars.map(v => `${v}: ${!!process.env[v]}`),
    twilioNumber: process.env.TWILIO_PHONE_NUMBER,
    agentId: process.env.ELEVEN_LABS_AGENT_ID
  });
});