# Real-Time Architecture

The Express HTTP server and Socket.IO server share the existing JWT authentication configuration.

- Socket handshakes require the HTTP-only access cookie.
- Auction rooms are scoped by auction ID.
- Conversation rooms are scoped and membership-checked before joining.
- User notification rooms use `user:<userId>`.
- Accepted bids are persisted in Prisma transactions before broadcast.
- A server scheduler starts scheduled auctions, closes expired auctions, reserves and restores inventory, and creates a unique auction order and invoice for the winner.
- Notifications are persisted before real-time delivery.
