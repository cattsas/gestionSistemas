-- La migracion anterior creo la columna como NULL, pero en la base de
-- desarrollo y en schema.prisma es obligatoria. Aca se alinean. En la base
-- donde ya es NOT NULL no cambia nada.
ALTER TABLE `dvr` MODIFY `descripcion` VARCHAR(30) NOT NULL;
