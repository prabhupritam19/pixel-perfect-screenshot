# SkillSwap – Peer Skill Exchange & Time-Credit Platform

**College Roll Number: 2601030104**

## Introduction

SkillSwap is a web application where members teach each other skills and pay with time credits instead of money. A member can book a session with a mentor, spend credits to learn, and earn credits back by teaching a skill of their own.

The app runs entirely in the browser. It needs no login and no server: all data is saved in the browser's Local Storage, so it stays in place after a page refresh.

## Project Purpose

This project was built for a college Vibe Coding examination. Its purpose is to show a complete, working peer-to-peer learning platform in which:

- every member's time has equal value, measured in credits;
- credits move between learners and mentors under clear, fair rules;
- every button and screen works, with no placeholder features.

## Main Features

### 1. Landing Page

- Shows the project name, a short description and the college roll number 2601030104.
- Explains how SkillSwap works and links to every other module.
- A dropdown switches between demo members, and a **Reset Demo** button restores the original demo data.

### 2. Skill Marketplace

- Lists all skill offers (15 demo offers from 5 demo members) with mentor, category, level, credit cost and average rating.
- Search by text, filter by category and level, and sort the results.
- Book an open time slot; the credits are deducted immediately.
- Booking rules: one learner per slot, at most 3 active bookings per learner, no overlapping sessions, no booking your own offer, and no past or already taken slots.
- An offer with no open slots is marked **Fully Booked**, and a clear error appears when a member does not have enough credits.

### 3. Credit Wallet

- Shows the current member's credit balance; every member starts with 10 credits.
- Lists the full transaction history: bookings, refunds and earnings.
- The balance is always calculated from the transaction history, so the two can never disagree.

### 4. My Sessions

- Lists the sessions the current member has booked, each with a unique booking ID and status.
- Cancel a booked session: a 100% refund when cancelled 2 or more hours before the start, otherwise 50% (rounded down). The slot becomes available again.
- Rate a completed session from 1 to 5 stars, once per session. The rating updates the offer's average.

### 5. Mentor Desk

- Lists the sessions other members have booked with the current member.
- Mark a session complete after its start time; the mentor receives the credits only then. Cancelled sessions cannot be completed.
- Create a new skill offer with a title, category, level, credit cost and time slots.

## Technologies Used

- **React** – user interface and pages
- **TypeScript** – application logic with type checking
- **HTML** – page structure
- **CSS** – styling (written with Tailwind CSS), responsive on desktop and mobile
- **Local Storage** – saves all data in the browser, with no backend

## How to Run the Project

You need [Node.js](https://nodejs.org) (version 20 or newer) and npm.

```sh
# 1. Clone the repository
git clone <this-repository-url>
cd <repository-name>

# 2. Install the dependencies
npm install

# 3. Start the app
npm run dev
```

Then open the address shown in the terminal in your browser.

Other commands:

```sh
npm run build   # create a production build
npm test        # run the tests for the SkillSwap rules
```

## Project Structure

```text
src/
  routes/           pages: landing, marketplace, wallet, sessions, mentor
  components/       shared layout and interface parts
  lib/skillswap/    rules (logic.ts), demo data (seed.ts), saved state (store.tsx)
  test/             tests for the rules
```

## Notes

- All members, offers and ratings are demo data.
- Demo time slots are created relative to the day the app is first opened. Press **Reset Demo** for fresh slots.

---

SkillSwap – College Roll Number 2601030104
