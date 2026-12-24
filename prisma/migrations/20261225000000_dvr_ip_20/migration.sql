-- dvr.ip admite 5 caracteres mas (de 15 a 20): lo justo para IP:puerto
-- (ej. 192.168.100.100:8080).
ALTER TABLE `dvr` MODIFY COLUMN `ip` VARCHAR(20) NOT NULL;
