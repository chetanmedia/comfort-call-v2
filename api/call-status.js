import 'dotenv/config';

export default async function handler(req, res) {
  // Log call status updates
  console.log('Call Status Update:', {
    callSid: req.body.CallSid,
    status: req.body.CallStatus,
    duration: req.body.CallDuration,
    timestamp: new Date().toISOString()
  });

  res.status(200).end();
}

