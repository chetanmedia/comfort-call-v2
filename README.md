# Call Me App

A simple web application that allows users to receive a phone call by clicking a button. Built with Node.js, Express, and Twilio.

## Prerequisites

- Node.js installed on your system
- A Twilio account with:
  - Account SID
  - Auth Token
  - Twilio Phone Number

## Setup

1. Clone this repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the root directory with your Twilio credentials:
   ```
   TWILIO_ACCOUNT_SID=your_account_sid_here
   TWILIO_AUTH_TOKEN=your_auth_token_here
   TWILIO_PHONE_NUMBER=your_twilio_phone_number_here
   ```

4. Start the server:
   ```bash
   npm start
   ```

5. Open your browser and navigate to `http://localhost:3000`

## Usage

1. Enter your phone number in the input field
2. Click the "Call Me" button
3. You should receive a call from your Twilio phone number

## Note

This app uses Twilio's demo TwiML for the call content. You can customize the call behavior by creating your own TwiML or using Twilio's TwiML bins.
