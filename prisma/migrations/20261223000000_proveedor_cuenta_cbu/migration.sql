-- Datos bancarios opcionales del proveedor.
-- Idempotente: la base real ya tenia las columnas (agregadas a mano, como NOT NULL);
-- las bases nuevas o de test no. Los 0 cargados como relleno pasan a NULL.
ALTER TABLE `proveedor`
  ADD COLUMN IF NOT EXISTS `Cuenta_BIT` INT NULL,
  ADD COLUMN IF NOT EXISTS `CBU` VARCHAR(22) NULL;

ALTER TABLE `proveedor`
  MODIFY COLUMN `Cuenta_BIT` INT NULL,
  MODIFY COLUMN `CBU` VARCHAR(22) NULL;

UPDATE `proveedor` SET `Cuenta_BIT` = NULL WHERE `Cuenta_BIT` = 0;
UPDATE `proveedor` SET `CBU` = NULL WHERE `CBU` = '0' OR `CBU` = '';
