-- CreateTable
CREATE TABLE `ajuste` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `fecha` DATE NOT NULL,
    `id_articulo` INTEGER NOT NULL,
    `cantidad` INTEGER NOT NULL,
    `motivo` VARCHAR(100) NOT NULL,
    INDEX `id_articulo`(`id_articulo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ajuste` ADD CONSTRAINT `ajuste_ibfk_1` FOREIGN KEY (`id_articulo`) REFERENCES `articulo`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;
