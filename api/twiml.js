import 'dotenv/config';
import twilio from 'twilio';

export default function handler(req, res) {
  const { message } = req.query;
  const VoiceResponse = twilio.twiml.VoiceResponse;
  const twiml = new VoiceResponse();

  // Add a pause for natural feel
  twiml.pause({ length: 1 });
  
  // Add the message using Twilio's text-to-speech
  // Using Polly.Joanna-Neural voice for natural sound
  twiml.say({
    voice: 'Polly.Joanna-Neural',
    language: 'en-US'
  }, message || 'Hello! This is your scheduled call.');

  // Set response header
  res.setHeader('Content-Type', 'text/xml');
  res.send(twiml.toString());
}

