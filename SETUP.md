# Setup Guide

## Environment Variables Setup

### Step 1: Create `.env.local` file

Create a file named `.env.local` in the root directory of the project (`W:\NSE_ASSISTANT\.env.local`).

### Step 2: Get your Supabase credentials

1. Go to [https://app.supabase.com](https://app.supabase.com)
2. Select your project
3. Navigate to **Settings** → **API**
4. Copy the following values:
   - **Project URL** (this is your `NEXT_PUBLIC_SUPABASE_URL`)
   - **anon public** key (this is your `NEXT_PUBLIC_SUPABASE_ANON_KEY`)

### Step 3: Add credentials to `.env.local`

Open `.env.local` and add your credentials:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://gewevzplbctavtdmcbcw.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_tEZXmNsjR_QmLOgDUjI-FQ_0WayzJJP

# API Configuration (optional - defaults shown)
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8001
```

**Important Notes:**
- Replace `https://your-project-id.supabase.co` with your actual Supabase project URL
- Replace `your-anon-key-here` with your actual anon public key
- Never commit `.env.local` to git (it's already in `.gitignore`)
- Restart your Next.js dev server after creating/updating `.env.local`

### Step 4: Run the Supabase schema

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Open the file `supabase/schema.sql` from this project
4. Copy and paste the entire SQL script into the SQL Editor
5. Click **Run** to execute the schema

This will create all necessary tables:
- `users` - User profiles
- `portfolio_holdings` - Your stock holdings
- `transactions` - Transaction history
- `advisory_history` - Advisory records
- `backtest_results` - Backtest results
- `market_data_cache` - Market data cache

### Step 5: Set up Authentication (Optional but Recommended)

If you want to use authentication:

1. In Supabase dashboard, go to **Authentication** → **Providers**
2. Enable the authentication methods you want (Email, Google, etc.)
3. The app will automatically use Supabase Auth

## Testing the Connection

After setting up `.env.local`, restart your dev server:

```bash
npm run dev
```

The Portfolio page should now be able to connect to Supabase. If you see any errors, check:
1. Your `.env.local` file has the correct values
2. The Supabase schema has been run
3. Your Supabase project is active
