# Viva Demonstration

1. Start XAMPP MariaDB.
2. Run `npm run dev:backend` and `npm run dev:frontend`.
3. Sign in as `farmer@agronexus.test`.
4. Open My Products and verify the 15 demonstration listings.
5. Open Create Auction and create a two-minute wheat auction.
6. Open another browser context as `buyer@agronexus.test`.
7. Open Live Auctions and join the auction.
8. Place an incremented bid.
9. Open another buyer context and place a higher bid.
10. Wait for the auction to finish and verify winner, order and invoice.
11. Open Messages and send a persistent real-time private message.

Use the existing local `DEMO_PASSWORD` environment value. Do not display or commit the password.

Verified browser result:
- Created auction: `Viva Wheat Auction`
- Live highest bid progressed from PKR 100 to PKR 110 to PKR 120.
- Buyer2 won with a quantity of 2 KG.
- Winner order subtotal: PKR 240.
- Buyer/farmer messages persisted across refresh.
