import 'dotenv/config';
import twilio from 'twilio';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const { message, phoneNumber, scheduleTime } = req.body;
  
  console.log('Received request:', {
    message,
    phoneNumber,
    scheduleTime,
    twilioSid: process.env.TWILIO_ACCOUNT_SID ? 'Present' : 'Missing',
    twilioToken: process.env.TWILIO_AUTH_TOKEN ? 'Present' : 'Missing',
    twilioNumber: process.env.TWILIO_PHONE_NUMBER
  });

  try {
    // Convert scheduleTime to Unix timestamp
    const scheduledTimestamp = new Date(scheduleTime).getTime();
    const now = Date.now();

    // Validate schedule time is in the future
    if (scheduledTimestamp <= now) {
      return res.status(400).json({
        success: false,
        error: 'Schedule time must be in the future'
      });
    }

    // Initialize Twilio client
    const client = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );

    // Sanitize the message for TwiML
    const sanitizedMessage = message
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

    // Create the scheduled call
    const call = await client.calls.create({
      url: `${req.headers.origin}/api/twiml.js?message=${encodeURIComponent(sanitizedMessage)}`,
      to: phoneNumber,
      from: process.env.TWILIO_PHONE_NUMBER,
      statusCallback: `${req.headers.origin}/api/call-status`,
      statusCallbackEvent: ['completed'],
      scheduleType: 'fixed',
      scheduledTime: new Date(scheduleTime).toISOString()
    });

    console.log('Call scheduled successfully:', {
      callSid: call.sid,
      scheduledTime: scheduleTime
    });

    res.json({
      success: true,
      scheduledTime: scheduleTime,
      callSid: call.sid
    });
  } catch (error) {
    console.error('Error scheduling call:', {
      error: error.message,
      code: error.code,
      moreInfo: error.moreInfo,
      status: error.status,
      details: error.details
    });
    
    let errorMessage = 'Failed to schedule call. ';
    if (error.code === 21211) {
      errorMessage += 'Invalid phone number format. Please include country code (e.g., +1234567890)';
    } else if (error.code === 20003) {
      errorMessage += 'Authentication failed. Please check Twilio credentials.';
    } else {
      errorMessage += error.message || 'Please try again.';
    }

    res.status(500).json({ 
      success: false, 
      error: errorMessage
    });
  }
}