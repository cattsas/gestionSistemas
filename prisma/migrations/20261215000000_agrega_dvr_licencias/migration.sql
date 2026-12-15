-- Las tablas ya existian en la base de desarrollo (se crearon a mano), asi que
-- IF NOT EXISTS: en esa base no cambia nada, en las nuevas y en la de tests las crea.
CREATE TABLE IF NOT EXISTS `dvr` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `ip` VARCHAR(15) NOT NULL,
    `pass` VARCHAR(30) NOT NULL,
    `red24` BOOLEAN NOT NULL,
    `patron` VARCHAR(1) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `licencias` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `producto` VARCHAR(30) NOT NULL,
    `clave` VARCHAR(30) NOT NULL,
    `vto` DATE NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
