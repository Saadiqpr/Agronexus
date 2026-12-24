ALTER TABLE `DiseaseReport`
  ADD COLUMN `cropName` VARCHAR(191) NULL,
  ADD COLUMN `diseaseName` VARCHAR(191) NULL,
  ADD COLUMN `alternatives` JSON NULL,
  ADD COLUMN `modelName` VARCHAR(191) NULL,
  ADD COLUMN `inferenceDurationMs` DOUBLE NULL;
