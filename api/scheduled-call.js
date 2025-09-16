import twilio from 'twilio';

// Initialize Twilio client
const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

// Store scheduled calls in memory
const scheduledCalls = new Map();

export async function handleScheduledCall(req, res) {
  const { phoneNumber, message, scheduleTime } = req.body;
  
  try {
    const scheduledTime = new Date(scheduleTime);
    const now = new Date();
    const delayMs = scheduledTime.getTime() - now.getTime();

    console.log('Scheduling reminder call:', {
      phoneNumber,
      message,
      scheduledTime: scheduledTime.toLocaleString(),
      currentTime: now.toLocaleString(),
      delayInMinutes: Math.round(delayMs / 1000 / 60)
    });

    if (scheduledTime <= now) {
      return res.status(400).json({
        success: false,
        error: 'Please select a time at least 1 minute in the future'
      });
    }

    // Generate a unique ID for this scheduled call
    const scheduleId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Store the scheduled call info
    scheduledCalls.set(scheduleId, {
      phoneNumber,
      message,
      scheduledTime: scheduledTime.toLocaleString(),
      status: 'scheduled'
    });

    // Schedule the call using setTimeout
    const timeoutId = setTimeout(async () => {
      try {
        console.log('Executing scheduled call:', {
          scheduleId,
          phoneNumber,
          scheduledTime: scheduledTime.toLocaleString()
        });

        // Create TwiML for the message
        const twiml = `
          <Response>
            <Pause length="1"/>
            <Say voice="Polly.Joanna-Neural" language="en-US">${message || 'This is your scheduled reminder call.'}</Say>
          </Response>
        `;

        // Make the call when the timer expires
        const call = await twilioClient.calls.create({
          twiml: twiml,
          to: phoneNumber,
          from: process.env.TWILIO_PHONE_NUMBER,
          statusCallback: `${req.protocol}://${req.get('host')}/api/call-status`,
          statusCallbackEvent: ['initiated', 'ringing', 'answered', 'completed']
        });

        // Update the call status
        scheduledCalls.set(scheduleId, {
          ...scheduledCalls.get(scheduleId),
          status: 'executed',
          callSid: call.sid
        });

        console.log('Scheduled call executed:', {
          scheduleId,
          callSid: call.sid,
          status: call.status
        });
      } catch (error) {
        console.error('Error executing scheduled call:', {
          scheduleId,
          error: error.message
        });
        
        // Update the call status
        scheduledCalls.set(scheduleId, {
          ...scheduledCalls.get(scheduleId),
          status: 'failed',
          error: error.message
        });
      }
    }, delayMs);

    // Store the timeout ID for potential cancellation
    scheduledCalls.set(scheduleId, {
      ...scheduledCalls.get(scheduleId),
      timeoutId
    });

    console.log('Call scheduled successfully:', {
      scheduleId,
      phoneNumber,
      scheduledTime: scheduledTime.toLocaleString(),
      delayInMinutes: Math.round(delayMs / 1000 / 60)
    });

    res.json({
      success: true,
      scheduleId,
      scheduledTime: scheduledTime.toLocaleString(),
      message: `Call scheduled for ${scheduledTime.toLocaleString()}`
    });
  } catch (error) {
    console.error('Scheduling Error:', {
      message: error.message,
      code: error.code,
      moreInfo: error.moreInfo,
      stack: error.stack
    });

    res.status(500).json({ 
      success: false, 
      error: `Failed to schedule call: ${error.message}` 
    });
  }
}

// Optional: Add function to get scheduled call status
export function getScheduledCallStatus(scheduleId) {
  return scheduledCalls.get(scheduleId);
}

// Optional: Add function to cancel scheduled call
export function cancelScheduledCall(scheduleId) {
  const scheduledCall = scheduledCalls.get(scheduleId);
  if (scheduledCall && scheduledCall.timeoutId) {
    clearTimeout(scheduledCall.timeoutId);
    scheduledCalls.set(scheduleId, {
      ...scheduledCall,
      status: 'cancelled'
    });
    return true;
  }
  return false;
}