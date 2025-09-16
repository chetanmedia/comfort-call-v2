import 'dotenv/config';
import twilio from 'twilio';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const { phoneNumber } = req.body;
  
  try {
    // Initialize Twilio client
    const client = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );

    // Make the call with a default message
    const call = await client.calls.create({
      twiml: '<Response><Pause length="1"/><Say voice="Polly.Joanna-Neural" language="en-US">Hello! This is your requested call.</Say></Response>',
      to: phoneNumber,
      from: process.env.TWILIO_PHONE_NUMBER
    });

    res.json({
      success: true,
      callSid: call.sid
    });
  } catch (error) {
    console.error('Error making call:', error.message);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
}