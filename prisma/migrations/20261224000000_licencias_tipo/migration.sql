-- Tipo de la licencia: licencia o certificado.
-- Idempotente: la base real ya tenia la columna (agregada a mano, con dos
-- valores '' sobrantes en el ENUM); las bases nuevas o de test no.
ALTER TABLE `licencias`
  ADD COLUMN IF NOT EXISTS `tipo` ENUM('licencia', 'certificado') NOT NULL DEFAULT 'licencia';

UPDATE `licencias` SET `tipo` = 'licencia' WHERE `tipo` = '';

-- Queda sin valor por defecto: el formulario obliga a elegir.
ALTER TABLE `licencias`
  MODIFY COLUMN `tipo` ENUM('licencia', 'certificado') NOT NULL;
