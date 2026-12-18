-- AlterTable
-- NULL: los movimientos anteriores no tienen usuario registrado.
ALTER TABLE `compra` ADD COLUMN `realizado_por` VARCHAR(30) NULL;
ALTER TABLE `entrega` ADD COLUMN `realizado_por` VARCHAR(30) NULL;
ALTER TABLE `ajuste` ADD COLUMN `realizado_por` VARCHAR(30) NULL;
ALTER TABLE `mantenimiento` ADD COLUMN `realizado_por` VARCHAR(30) NULL;
