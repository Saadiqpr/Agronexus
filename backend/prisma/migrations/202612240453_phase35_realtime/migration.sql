ALTER TABLE `Auction` DROP FOREIGN KEY `Auction_productId_fkey`;
DROP INDEX `Auction_productId_key` ON `Auction`;
CREATE INDEX `Auction_productId_idx` ON `Auction`(`productId`);
ALTER TABLE `Auction`
  ADD CONSTRAINT `Auction_productId_fkey`
  FOREIGN KEY (`productId`) REFERENCES `Product`(`id`)
  ON DELETE CASCADE ON UPDATE CASCADE;
