ALTER TABLE `Product`
  ADD COLUMN `reservedStock` DECIMAL(12,3) NOT NULL DEFAULT 0;

ALTER TABLE `Auction`
  ADD COLUMN `title` VARCHAR(191) NOT NULL DEFAULT 'Agricultural Auction',
  ADD COLUMN `description` TEXT NOT NULL,
  ADD COLUMN `minimumIncrementPkr` DECIMAL(14,2) NOT NULL DEFAULT 100,
  ADD COLUMN `quantity` DECIMAL(12,3) NOT NULL DEFAULT 1,
  ADD COLUMN `weightUnit` VARCHAR(191) NOT NULL DEFAULT 'KG',
  ADD COLUMN `city` VARCHAR(191) NOT NULL DEFAULT 'Lahore',
  ADD COLUMN `winnerId` VARCHAR(191) NULL;

CREATE TABLE `CheckoutIdempotency` (
  `id` VARCHAR(191) NOT NULL,
  `buyerId` VARCHAR(191) NOT NULL,
  `key` VARCHAR(191) NOT NULL,
  `orderIds` JSON NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `CheckoutIdempotency_buyerId_key_key`(`buyerId`, `key`),
  INDEX `CheckoutIdempotency_buyerId_idx`(`buyerId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
