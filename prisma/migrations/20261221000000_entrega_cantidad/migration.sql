-- AlterTable
-- Las entregas existentes eran de 1 unidad cada una: el DEFAULT 1 conserva el stock actual.
ALTER TABLE `entrega` ADD COLUMN `cantidad` INTEGER NOT NULL DEFAULT 1;
