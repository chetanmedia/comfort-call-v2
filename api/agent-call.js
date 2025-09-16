import twilio from 'twilio';
import axios from 'axios';

// Initialize Twilio client
const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

export async function handleAgentCall(req, res) {
  const { phoneNumber } = req.body;
  
  try {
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

    console.log('Sending request to ElevenLabs');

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
          console.log('Agent Call Status:', {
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
    console.error('Agent Call Error:', {
      message: error.message,
      code: error.code,
      response: error.response?.data,
      stack: error.stack
    });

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
}
