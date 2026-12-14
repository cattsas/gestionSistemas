-- El vinculo pasa de equipo.mantenimiento (uno solo) a mantenimiento.equipo
-- (historial). El orden importa: si algun mantenimiento no tiene equipo, el
-- MODIFY falla antes de que se borre nada.
ALTER TABLE `mantenimiento` ADD COLUMN `equipo` INTEGER NULL;

UPDATE `mantenimiento` m
JOIN (
    SELECT `mantenimiento`, MIN(`id`) AS `id`
    FROM `equipo`
    WHERE `mantenimiento` IS NOT NULL
    GROUP BY `mantenimiento`
) e ON e.`mantenimiento` = m.`id`
SET m.`equipo` = e.`id`;

ALTER TABLE `mantenimiento` MODIFY `equipo` INTEGER NOT NULL;

CREATE INDEX `equipo` ON `mantenimiento`(`equipo`);

ALTER TABLE `mantenimiento` ADD CONSTRAINT `mantenimiento_ibfk_2` FOREIGN KEY (`equipo`) REFERENCES `equipo`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `equipo` DROP FOREIGN KEY `equipo_ibfk_2`;

DROP INDEX `mantenimiento` ON `equipo`;

ALTER TABLE `equipo` DROP COLUMN `mantenimiento`;
