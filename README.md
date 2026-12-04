# Astrology & Numerology booking (Next.js + Supabase, English / Tamil)

## 1. Supabase (database)
1. Create a project at https://supabase.com (an India region such as Mumbai is a good choice).
2. SQL Editor > New query > paste all of `supabase/schema.sql` > Run.
3. From the project's API Keys settings copy the **Project URL** and a **secret key**
   (`sb_secret_...`; the legacy `service_role` key also works).
   The secret key has full access: never share it or put it in browser code.

## 2. Run on your computer
Needs Node.js 22.
1. `npm install`
2. Copy `.env.example` to `.env.local` and fill SUPABASE_URL, SUPABASE_SECRET_KEY, ADMIN_PASSWORD.
3. `npm run dev`, then open http://localhost:3000 (owner page: /admin, any username).
4. `npm test` runs the form and message checks.

## 3. Deploy to Vercel
1. Put this folder in a private GitHub repository.
2. Vercel > Add New > Project > import it.
3. Add the same variables under Environment Variables, then Deploy.
   After changing a variable, redeploy.
Check Vercel's terms: the free Hobby plan is meant for non-commercial use.

## Your details
Edit `config/business.json` (name, phone, WhatsApp number with 91, email, address, hours,
about, services, slots; closedWeekdays 0 = Sunday ... 6 = Saturday), then redeploy.

## Messages
Channels with no keys are skipped and not shown to the visitor. The visitor always gets a
free **Send on WhatsApp** button, which opens a chat to your number with the booking details;
nothing is sent until they tap Send.

All templates use five values: name, service, date, time, booking ref.

- **Email (free with Gmail):** turn on 2-step verification, create an App Password, set
  SMTP_HOST=smtp.gmail.com, SMTP_PORT=465, SMTP_USER, SMTP_PASS, OWNER_EMAIL.
- **Automatic WhatsApp (paid):** Meta Cloud API. Create approved Utility templates (`en`, `ta`):
  "Hello {{1}}, your appointment for {{2}} is confirmed on {{3}} at {{4}}. Booking ref {{5}}. Thank you."
  "வணக்கம் {{1}}, {{2}} சேவைக்கான உங்கள் சந்திப்பு {{3}} அன்று {{4}} மணிக்கு உறுதி செய்யப்பட்டது. பதிவு எண் {{5}}. நன்றி."
- **SMS (paid):** MSG91 with DLT registration; use ##var1## to ##var5## in the templates.

## Limits
One booking per time slot. No online payment, mobile OTP or reminders.
Cancelling frees the slot but does not message the customer.
